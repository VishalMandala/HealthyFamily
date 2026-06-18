import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reportDate: { type: Type.STRING, description: "Date of the lab report in YYYY-MM-DD format" },
    patientName: { type: Type.STRING, description: "Name of the patient on the report" },
    metrics: {
      type: Type.ARRAY,
      description: "List of extracted health metrics found in the report.",
      items: {
        type: Type.OBJECT,
        properties: {
          type: { 
            type: Type.STRING, 
            description: "The specific metric type. Must be one of: 'weight', 'height', 'bmi', 'hba1c', 'fasting_sugar', 'bp_systolic', 'bp_diastolic', 'thyroid_tsh', 'thyroid_t3', 'thyroid_t4'" 
          },
          value: { type: Type.NUMBER, description: "The numeric value of the metric" },
          unit: { type: Type.STRING, description: "The unit of measurement (e.g., mg/dL, %, mIU/L)" }
        },
        required: ["type", "value", "unit"]
      }
    },
    aiNotes: { type: Type.STRING, description: "Any overall notes, abnormalities, or warnings from the AI" }
  },
  required: ["metrics", "reportDate"]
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
            { text: "Analyze this medical lab report or blood test. Extract the report date, patient name, and any relevant health metrics. Specifically look for Blood Sugar (HbA1c, Fasting Sugar), Thyroid panel (TSH, T3, T4), Blood Pressure (Systolic, Diastolic), and physical measurements (Weight, Height, BMI)." },
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: imageBase64.split(',')[1] || imageBase64, // strip data:image/jpeg;base64, prefix if present
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: analysisSchema,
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
    console.error('Error analyzing lab report:', error);
    return NextResponse.json({ error: error.message || 'Failed to analyze lab report' }, { status: 500 });
  }
}
