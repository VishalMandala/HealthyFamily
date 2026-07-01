import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const analysisSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reportDate: { type: Type.STRING, description: "Date of the radiology report in YYYY-MM-DD format" },
    patientName: { type: Type.STRING, description: "Name of the patient on the report" },
    reportType: { type: Type.STRING, description: "Type of radiology scan (e.g., MRI Brain, Chest X-Ray, Abdominal Ultrasound)" },
    clinicalIndication: { type: Type.STRING, description: "The reason for the exam, translated into plain English" },
    findings: { type: Type.STRING, description: "Detailed findings of the scan, translated from medical jargon into plain, easy-to-understand English" },
    impression: { type: Type.STRING, description: "The radiologist's final impression or conclusion, translated into plain, easy-to-understand English" },
    severity: { 
      type: Type.STRING, 
      description: "Assess the overall severity of the findings. Must be one of: 'normal', 'benign', 'attention_needed', 'urgent'" 
    },
    keyMeasurements: {
      type: Type.ARRAY,
      description: "List of critical measurements found in the scan (e.g., nodule sizes, organ dimensions)",
      items: {
        type: Type.OBJECT,
        properties: {
          entity: { type: Type.STRING, description: "The anatomical entity or anomaly (e.g., 'Right lung nodule', 'Liver')" },
          measurement: { type: Type.STRING, description: "The exact measurement or dimensions (e.g., '1.2 x 0.8 cm')" }
        },
        required: ["entity", "measurement"]
      }
    },
    recommendedFollowUp: { type: Type.STRING, description: "Any follow-up recommendations mentioned by the radiologist (e.g., 'Follow-up CT in 6 months', 'Clinical correlation required')" }
  },
  required: ["reportDate", "reportType", "findings", "impression", "severity", "keyMeasurements"]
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
            { text: "Analyze this medical radiology or imaging report (e.g. MRI, CT, X-Ray, Ultrasound). Extract the report date, scan type, and the clinical indication. Read the Findings carefully to extract any specific key measurements (e.g. dimensions of cysts, nodules, organs). Then, translate the highly technical medical jargon of the Findings and Impression into plain, reassuring, and easy-to-understand English for the patient. Finally, categorize the overall severity and note any recommended follow-ups." },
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
        temperature: 0.2, // Slightly higher temperature to allow natural language translation
      }
    });

    const text = response.text;
    if (!text) {
      throw new Error("No text returned from Gemini");
    }

    const parsed = JSON.parse(text);
    return NextResponse.json(parsed);

  } catch (error: any) {
    console.error('Error analyzing radiology report:', error);
    return NextResponse.json({ error: error.message || 'Failed to analyze radiology report' }, { status: 500 });
  }
}
