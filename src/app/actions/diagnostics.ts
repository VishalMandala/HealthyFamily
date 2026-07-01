'use server';

import { createClient } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { GoogleGenAI, Type, Schema } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Stage A: Strict JSON Extraction Schema
const reportExtractionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    confidence_score: {
      type: Type.NUMBER,
      description: "A score from 0.0 to 1.0 indicating how confident you are in this extraction overall. If any part of the PDF is blurry, ambiguous, or hard to read, lower this score.",
    },
    observations: {
      type: Type.ARRAY,
      description: "List of extracted analytes/tests from the lab report.",
      items: {
        type: Type.OBJECT,
        properties: {
          test_name: { type: Type.STRING },
          loinc_code: { type: Type.STRING, description: "Infer the standard LOINC code for this test if possible, else leave empty." },
          value: { type: Type.NUMBER, description: "The numeric result of the test. Null if qualitative." },
          value_string: { type: Type.STRING, description: "The string result if qualitative (e.g., 'Positive', 'Clear')." },
          unit: { type: Type.STRING, description: "The unit of measurement exactly as printed on the report." },
          ucum_unit: { type: Type.STRING, description: "The canonical UCUM equivalent of the unit." },
          reference_range_low: { type: Type.NUMBER },
          reference_range_high: { type: Type.NUMBER },
          reference_range_text: { type: Type.STRING, description: "The full text of the reference range printed." }
        },
        required: ["test_name"]
      }
    }
  },
  required: ["confidence_score", "observations"]
};

/**
 * Stage A: AI Extraction
 * Stage B: Deterministic Flagging Engine
 */
export async function extractAndParseLabReport(fileBase64: string, mimeType: string, reportId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error('Not authenticated');

  // Verify the report exists
  const { data: reportData, error: reportErr } = await supabase
    .from('fhir_diagnostic_report')
    .select('id, patient_id')
    .eq('id', reportId)
    .single();

  if (reportErr || !reportData) throw new Error('Report not found');

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { data: fileBase64, mimeType } },
            { text: "Extract all lab test results and observations from this diagnostic report." }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: reportExtractionSchema,
        temperature: 0.1,
      }
    });

    const textRes = response.text;
    if (!textRes) throw new Error("No response from AI");
    
    const parsedData = JSON.parse(textRes);
    
    // Confidence Gate (Stage A)
    const requiresHumanReview = parsedData.confidence_score < 0.85;

    // Update Report Status
    await supabase.from('fhir_diagnostic_report')
      .update({
        human_review_required: requiresHumanReview,
        human_review_status: requiresHumanReview ? 'pending' : 'approved',
        ai_metadata: {
          model: 'gemini-2.5-flash',
          confidence_score: parsedData.confidence_score,
          processed_at: new Date().toISOString()
        }
      })
      .eq('id', reportId);
    
    const obsStatus = requiresHumanReview ? 'preliminary' : 'final';
    
    for (const obs of parsedData.observations) {
      // Stage B: Deterministic Flagging Engine
      let interpretation = 'N'; // Normal default
      
      if (obs.value !== null && obs.value !== undefined) {
         // 1. Fallback to extracted printed reference ranges
         if (obs.reference_range_low !== undefined && obs.value < obs.reference_range_low) interpretation = 'L';
         if (obs.reference_range_high !== undefined && obs.value > obs.reference_range_high) interpretation = 'H';
         
         // 2. Strict Check against Clinician-Vetted Critical Values Table
         if (obs.loinc_code) {
           const { data: criticalData } = await supabase
             .from('critical_values_table')
             .select('panic_low_value, panic_high_value')
             .eq('loinc_code', obs.loinc_code)
             .limit(1)
             .maybeSingle();
             
           if (criticalData) {
             if (criticalData.panic_low_value && obs.value < criticalData.panic_low_value) interpretation = 'LL';
             if (criticalData.panic_high_value && obs.value > criticalData.panic_high_value) interpretation = 'HH';
           }
         }
      }

      // Create FHIR Observation
      const { data: insertedObs, error: obsErr } = await supabase
        .from('fhir_observation')
        .insert({
          report_id: reportId,
          patient_id: reportData.patient_id,
          status: obsStatus,
          code_loinc: obs.loinc_code || null,
          code_text: obs.test_name,
          value_quantity: obs.value || null,
          value_string: obs.value_string || null,
          unit_original: obs.unit || null,
          unit_ucum: obs.ucum_unit || null,
          reference_range_low: obs.reference_range_low || null,
          reference_range_high: obs.reference_range_high || null,
          reference_range_text: obs.reference_range_text || null,
          interpretation: interpretation
        })
        .select('id')
        .single();
        
      // Trigger Urgent Clinical Routing (Stage B)
      if (insertedObs && (interpretation === 'HH' || interpretation === 'LL')) {
        await supabase
          .from('fhir_communication_request')
          .insert({
            status: 'active',
            priority: 'stat', // Highest priority
            subject_patient_id: reportData.patient_id,
            payload_content_string: `CRITICAL LAB VALUE (${interpretation}): ${obs.test_name} is ${obs.value} ${obs.unit}. Reference: ${obs.reference_range_text}`,
            about_observation_id: insertedObs.id,
            requires_acknowledgement: true
          });
          
        // Additionally push the calm notification to the patient (Non-diagnostic)
        await fetch(process.env.NEXT_PUBLIC_APP_URL + '/api/push/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: reportData.patient_id,
            title: 'Lab Results Available',
            body: 'One or more results are outside the typical range. Your doctor has been notified and will follow up. Tap to view.',
            url: '/dashboard/vault'
          })
        }).catch(() => {});
      }
    }

    revalidatePath('/diagnostic-dashboard/appointments');
    return { success: true, requiresHumanReview };
    
  } catch (error: any) {
    console.error("Extraction error:", error);
    return { success: false, error: error.message };
  }
}

export async function acknowledgeCriticalAlert(communicationId: string) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('fhir_communication_request')
    .update({
      status: 'completed',
      acknowledged_at: new Date().toISOString()
    })
    .eq('id', communicationId);

  if (error) return { success: false, error: 'Failed to acknowledge' };

  revalidatePath('/doctor-dashboard');
  return { success: true };
}
