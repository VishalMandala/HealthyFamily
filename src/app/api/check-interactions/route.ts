import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const interactionSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    interactions: {
      type: Type.ARRAY,
      description: "List of drug interactions found between the provided medications",
      items: {
        type: Type.OBJECT,
        properties: {
          drug1: { type: Type.STRING, description: "Name of the first drug" },
          drug2: { type: Type.STRING, description: "Name of the second drug" },
          severity: {
            type: Type.STRING,
            description: "Severity of the interaction. Must be one of: 'minor', 'moderate', 'severe', 'contraindicated'"
          },
          description: { type: Type.STRING, description: "Plain English explanation of what happens when these two drugs are taken together" },
          recommendation: { type: Type.STRING, description: "What the patient should do — in plain, actionable English" }
        },
        required: ["drug1", "drug2", "severity", "description", "recommendation"]
      }
    },
    safeCount: { type: Type.NUMBER, description: "Number of medication pairs that are safe to take together" },
    overallRisk: {
      type: Type.STRING,
      description: "Overall risk level of this medication combination. Must be one of: 'low', 'moderate', 'high'"
    },
    summary: { type: Type.STRING, description: "A brief plain English summary of the overall interaction analysis" },
    disclaimer: { type: Type.STRING, description: "Medical disclaimer" }
  },
  required: ["interactions", "safeCount", "overallRisk", "summary", "disclaimer"]
};

export async function POST(req: Request) {
  try {
    const { medications } = await req.json();

    if (!medications || medications.length < 2) {
      return NextResponse.json({ error: 'At least 2 medications are required' }, { status: 400 });
    }

    const medList = medications.map((m: any) => `${m.name} (${m.dosage})`).join(', ');

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `You are a clinical pharmacist. A patient is currently taking the following medications simultaneously:

${medList}

Analyze ALL possible pairwise drug interactions between these medications. For each interaction found:
1. Explain in plain, non-medical English what could happen if these two drugs are taken together.
2. Rate the severity (minor, moderate, severe, or contraindicated).
3. Provide a clear, actionable recommendation.

If no interactions exist between a pair, do NOT list them — only list actual interactions.
Be thorough but do not invent interactions that don't exist in medical literature.`
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: interactionSchema,
        temperature: 0.1,
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No text returned from Gemini");
    }

    const parsed = JSON.parse(text);
    return NextResponse.json(parsed);

  } catch (error: any) {
    console.error('Error checking drug interactions:', error);
    return NextResponse.json({ error: error.message || 'Failed to check interactions' }, { status: 500 });
  }
}
