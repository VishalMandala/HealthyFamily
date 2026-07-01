'use server';

import { createClient } from '@/lib/supabase/server';
import { GoogleGenAI } from '@google/genai';
import { indexDocumentForRAG } from './ai-rag';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// System prompt for structured JSON extraction
const EXTRACTION_PROMPT = `
You are an expert medical AI parser. Your task is to extract structured health metrics from the provided medical document (such as a blood test report, prescription, or scan report).

Instructions:
1. Identify all measurable health metrics (e.g., Blood Sugar, Hemoglobin, LDL Cholesterol, Vitamin D, Blood Pressure, etc.).
2. For the 'type' field, use one of these EXACT keys if there is a match: 'hba1c', 'fasting_sugar', 'bp_systolic', 'bp_diastolic', 'weight', 'bmi', 'cholesterol', 'thyroid_tsh', 'thyroid_t3', 'thyroid_t4'. If there is no exact match, use a short, descriptive snake_case string (e.g. 'hemoglobin', 'vitamin_d', 'ldl_cholesterol').
3. For each metric, extract its numeric value and unit.
4. Determine the trend based on normal reference ranges usually provided in the report. Use "normal", "high", or "low". If not specified or clear, use "normal".
5. Provide a very brief 1-sentence interpretation of what the metric means in this context.

You MUST return a raw JSON object with the following structure exactly (do not wrap in markdown blocks like \`\`\`json):
{
  "metrics": [
    {
      "type": "string (e.g., 'Hemoglobin')",
      "value": number,
      "unit": "string (e.g., 'g/dL')",
      "trend": "string (only 'normal', 'high', or 'low')",
      "interpretation": "string"
    }
  ]
}

If no measurable metrics are found, return { "metrics": [] }.
`;

export async function parseDocumentWithAI(documentId: string, profileId: string) {
  try {
    const supabase = await createClient();

    // 1. Fetch the document record
    const { data: doc, error: docError } = await supabase
      .from('fhir_document_reference')
      .select('*')
      .eq('id', documentId)
      .single();

    if (docError || !doc) {
      throw new Error('Document not found');
    }

    // IDOR Check: Ensure the user actually has access to this profile
    const { data: hasAccess, error: accessError } = await supabase.rpc('check_profile_access', {
      target_profile_id: profileId
    });
    
    if (accessError || !hasAccess) {
      throw new Error('Unauthorized access to this document');
    }

    // 2. Fetch the file buffer using the Supabase Storage SDK (not public URL)
    const { data: fileBlob, error: downloadError } = await supabase.storage
      .from('vault_files')
      .download(doc.content_url);

    if (downloadError || !fileBlob) {
      throw new Error('Failed to download document file securely');
    }

    const arrayBuffer = await fileBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Data = buffer.toString('base64');
    
    // Determine mime type from extension
    const ext = doc.content_url.split('.').pop()?.toLowerCase();
    let mimeType = 'application/pdf';
    if (['jpg', 'jpeg'].includes(ext || '')) mimeType = 'image/jpeg';
    else if (ext === 'png') mimeType = 'image/png';
    else if (ext === 'webp') mimeType = 'image/webp';

    // 3. Call Gemini
    const aiResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [
          { text: EXTRACTION_PROMPT },
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            }
          }
        ]}
      ],
      config: {
        responseMimeType: "application/json",
      }
    });

    const responseText = aiResponse.text;
    if (!responseText) {
      throw new Error('No response from AI');
    }

    // Parse the JSON safely
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
    } catch (e) {
      // Attempt to clean up if it returned markdown despite instructions
      const cleaned = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      parsedData = JSON.parse(cleaned);
    }

    const metrics = parsedData.metrics || [];

    if (metrics.length > 0) {
      // 4. Insert metrics into public.health_metrics
      const insertPayload = metrics.map((m: any) => ({
        profile_id: profileId,
        type: m.type,
        value: m.value,
        unit: m.unit,
        date: doc.date || new Date().toISOString().split('T')[0],
        trend: m.trend,
        interpretation: m.interpretation,
        source_document_id: documentId
      }));

      const { error: insertError } = await supabase
        .from('health_metrics')
        .insert(insertPayload);

      if (insertError) {
        throw new Error('Failed to save metrics to database: ' + insertError.message);
      }
    }

    // 5. Update document status to parsed
    await supabase
      .from('fhir_document_reference')
      .update({ is_parsed: true })
      .eq('id', documentId);
      
    // 6. Trigger RAG Indexing in the background (fire and forget to not block UI)
    indexDocumentForRAG(documentId, profileId).catch(err => {
      console.error('Background RAG indexing failed:', err);
    });

    return { success: true, metricsCount: metrics.length };
  } catch (error: any) {
    console.error('AI Parsing Error:', error);
    return { success: false, error: error.message || 'Failed to parse document' };
  }
}
