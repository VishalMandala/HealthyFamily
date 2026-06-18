import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const systemInstruction = `You are a medical data extraction system.
You will be given a document (like a lab report or medical summary).
Your job is to extract specific biological markers and return them in STRICT JSON format.

The JSON array must contain objects with the following keys:
- "type": MUST be one of: "hba1c", "bp_systolic", "bp_diastolic", "weight", "bmi", "cholesterol", "thyroid_tsh"
- "value": A numerical value (float or int).
- "unit": A string for the unit (e.g., "kg", "mg/dL", "mmHg").
- "date": A date string in YYYY-MM-DD format representing when the test was taken. If not found, use the current date.

Only return the JSON array. Do not return markdown, do not return explanations.
Example output:
[
  { "type": "hba1c", "value": 5.4, "unit": "%", "date": "2026-06-16" },
  { "type": "weight", "value": 72.5, "unit": "kg", "date": "2026-06-16" }
]
`;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Missing GEMINI_API_KEY in environment variables.' },
        { status: 500 }
      );
    }

    const { base64Data, mimeType } = await req.json();

    if (!base64Data) {
      return NextResponse.json({ error: 'Missing document data' }, { status: 400 });
    }

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType || 'application/pdf'
              }
            },
            { text: "Extract the health metrics from this document." }
          ]
        }
      ],
      config: {
        systemInstruction,
        responseMimeType: 'application/json',
      }
    });

    const textResponse = response.text;
    const jsonMetrics = JSON.parse(textResponse || '[]');

    return NextResponse.json({ metrics: jsonMetrics });
  } catch (error: any) {
    console.error('Gemini Parsing Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to parse lab report' },
      { status: 500 }
    );
  }
}
