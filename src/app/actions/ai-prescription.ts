'use server';

import { createClient } from '@/lib/supabase/server';
import { GoogleGenAI } from '@google/genai';
import { awardXP } from './gamification';
import { revalidatePath } from 'next/cache';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const EXTRACTION_PROMPT = `
You are an expert pharmacist and medical AI parser. Your task is to extract the medications from the provided prescription or pill bottle image.

Instructions:
1. Identify all prescribed medications.
2. For each medication, extract the name, dosage, frequency, times of day, duration, and purpose if specified.
3. Determine the 'timesOfDay' as an array containing any of: "morning", "afternoon", "evening", "night".
4. Determine 'instructions' for any special rules (e.g., "take after food").

You MUST return a raw JSON object with the following structure exactly (do not wrap in markdown blocks like \`\`\`json):
{
  "medicines": [
    {
      "name": "string",
      "dosage": "string (e.g., '500mg')",
      "frequency": "string (e.g., 'Twice a day')",
      "timesOfDay": ["morning", "night"],
      "duration": "string (e.g., '5 days')",
      "purpose": "string or null",
      "instructions": "string or null"
    }
  ],
  "doctorName": "string or null",
  "date": "YYYY-MM-DD or null",
  "disclaimer": "string (a brief warning that AI extraction should be verified by a human)"
}

If no medicines are found, return { "medicines": [] }.
`;

export async function extractPrescriptionWithAI(imageBase64: string, mimeType: string, profileId: string, documentId?: string) {
  try {
    const supabase = await createClient();

    // Call Gemini
    const aiResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [
          { text: EXTRACTION_PROMPT },
          {
            inlineData: {
              data: imageBase64.replace(/^data:image\/\w+;base64,/, ''),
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

    // 3. Parse the JSON safely
    let parsedData;
    try {
      parsedData = JSON.parse(responseText);
    } catch (e) {
      const cleaned = responseText.replace(/\`\`\`json/g, '').replace(/\`\`\`/g, '').trim();
      parsedData = JSON.parse(cleaned);
    }

    const medicines = parsedData.medicines || [];

    // 4. Save to prescription_analyses
    const { data: analysis, error: analysisError } = await supabase
      .from('prescription_analyses')
      .insert({
        profile_id: profileId,
        document_id: documentId || null,
        image_url: '/images/prescription-placeholder.png', // We can update this later if we add real storage
        doctor_name: parsedData.doctorName,
        date: parsedData.date || new Date().toISOString().split('T')[0],
        medicines: medicines,
        ai_notes: 'Extracted automatically using Gemini Vision.',
        disclaimer: parsedData.disclaimer || 'Please verify the extracted medications.',
      })
      .select()
      .single();

    if (analysisError) {
      throw new Error('Failed to save analysis: ' + analysisError.message);
    }

    // 5. Award Gamification XP!
    await awardXP(profileId, 30);

    revalidatePath('/medications');
    revalidatePath('/prescriptions');

    return { 
      success: true, 
      medicinesCount: medicines.length,
      analysis: analysis 
    };
  } catch (error: any) {
    console.error('AI Prescription Parsing Error:', error);
    return { success: false, error: error.message || 'Failed to parse prescription' };
  }
}
