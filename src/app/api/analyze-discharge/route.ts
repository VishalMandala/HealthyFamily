import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    patientName: { type: Type.STRING, description: "Name of the patient on the discharge summary" },
    dischargeDate: { type: Type.STRING, description: "Date of discharge in YYYY-MM-DD format" },
    diagnosis: { type: Type.STRING, description: "The diagnosis or reason for hospitalization, translated into plain English" },
    procedureDone: { type: Type.STRING, description: "Any surgery or procedure performed, translated into plain English. If none, say 'No surgical procedure'" },
    carePlan: {
      type: Type.ARRAY,
      description: "A day-by-day home care plan for the first 14 days after discharge. Each entry covers what the patient/caregiver should do that day.",
      items: {
        type: Type.OBJECT,
        properties: {
          day: { type: Type.NUMBER, description: "Day number after discharge (1, 2, 3...)" },
          tasks: {
            type: Type.ARRAY,
            description: "List of care tasks for this day in plain English",
            items: { type: Type.STRING }
          },
          warnings: {
            type: Type.ARRAY,
            description: "Warning signs specific to this recovery stage. If the patient experiences any of these, they should contact a doctor immediately.",
            items: { type: Type.STRING }
          }
        },
        required: ["day", "tasks"]
      }
    },
    medications: {
      type: Type.ARRAY,
      description: "List of medications prescribed at discharge",
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING, description: "Name of the medication" },
          dosage: { type: Type.STRING, description: "Dosage amount (e.g., 500mg)" },
          frequency: { type: Type.STRING, description: "How often to take it (e.g., twice daily)" },
          duration: { type: Type.STRING, description: "How long to take it (e.g., 7 days, 2 weeks)" },
          purpose: { type: Type.STRING, description: "Plain English explanation of what this medicine does and why the patient needs it" }
        },
        required: ["name", "dosage", "frequency", "duration", "purpose"]
      }
    },
    followUpDate: { type: Type.STRING, description: "Recommended follow-up appointment date in YYYY-MM-DD format. If not specified, estimate based on the procedure." },
    followUpDoctor: { type: Type.STRING, description: "Name or specialty of the doctor to follow up with" },
    emergencySigns: {
      type: Type.ARRAY,
      description: "Critical emergency warning signs. If the patient experiences ANY of these, they must go to the Emergency Room IMMEDIATELY. Use urgent, clear, plain English.",
      items: { type: Type.STRING }
    },
    dietaryAdvice: { type: Type.STRING, description: "Plain English dietary recommendations during recovery" },
    activityRestrictions: { type: Type.STRING, description: "Plain English description of what physical activities to avoid and for how long" }
  },
  required: ["diagnosis", "carePlan", "medications", "emergencySigns"]
};

export async function POST(req: Request) {
  try {
    const { imageBase64, mimeType } = await req.json();

    if (!imageBase64) {
      return NextResponse.json({ error: 'Image data is required' }, { status: 400 });
    }

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: `You are a compassionate patient care coordinator. Analyze this hospital discharge summary document carefully.

Your most important job is to translate the complex medical language into a CLEAR, PLAIN ENGLISH, day-by-day home care plan that a non-medical family caregiver can follow.

Key instructions:
1. Create a 14-day care plan with specific daily tasks (wound care, exercises, diet changes).
2. For medications, explain in simple terms what each medicine does and WHY the patient needs it.
3. Emergency signs should be written in urgent, clear language: "GO TO THE ER IMMEDIATELY IF..."
4. Be warm and reassuring in tone — the family is scared and needs guidance.
5. If information is missing from the document, use your medical knowledge to fill in standard post-discharge care for that procedure/diagnosis.` },
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: imageBase64.split(',')[1] || imageBase64,
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: analysisSchema,
        temperature: 0.3,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No text returned from Gemini");
    }

    const parsed = JSON.parse(text);
    return NextResponse.json(parsed);

  } catch (error: any) {
    console.error('Error analyzing discharge summary:', error);
    return NextResponse.json({ error: error.message || 'Failed to analyze discharge summary' }, { status: 500 });
  }
}
