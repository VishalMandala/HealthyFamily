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
    }
  },
  required: ["reportDate", "reportType", "findings", "impression", "severity"]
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
            { text: "Analyze this medical radiology or imaging report (e.g. MRI, CT, X-Ray, Ultrasound). Extract the report date, scan type, and the clinical indication. Then, carefully read the Findings and the Impression/Conclusion. Your most important job is to translate the highly technical medical jargon into plain, reassuring, and easy-to-understand English for the patient. Finally, categorize the overall severity of the scan." },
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
