import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI, Schema, Type } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const prescriptionSchema: Schema = {
  type: Type.ARRAY,
  description: "List of medications extracted from the prescription",
  items: {
    type: Type.OBJECT,
    properties: {
      name: { type: Type.STRING, description: "Name of the medication (e.g., Metformin)" },
      dosage: { type: Type.STRING, description: "Dosage (e.g., 500mg)" },
      frequency: { type: Type.STRING, description: "How often to take it (e.g., Twice daily)" },
      duration: { type: Type.STRING, description: "Duration of the prescription (e.g., 5 days, 1 month)" },
      instructions: { type: Type.STRING, description: "Specific instructions (e.g., take after meals, before sleep)" },
      timesOfDay: {
        type: Type.ARRAY,
        items: { type: Type.STRING },
        description: "Select all that apply based on frequency/instructions: 'morning', 'afternoon', 'evening', 'night'"
      }
    },
    required: ["name", "dosage", "frequency", "timesOfDay"]
  }
};

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('image') as File | null;
    
    if (!file) {
      return NextResponse.json({ error: 'No image provided' }, { status: 400 });
    }

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json({ 
        error: 'Gemini API key not configured. Please add GEMINI_API_KEY to your environment variables.' 
      }, { status: 500 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    
    // Convert to base64 for Gemini
    const base64Data = buffer.toString('base64');
    const mimeType = file.type;

    const prompt = `
      You are a medical AI assistant helping a user extract medication information from a prescription image.
      Analyze the image and extract a list of all prescribed medications.
      If the image is not a prescription or no medications are found, return an empty array.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64Data,
                mimeType: mimeType
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: prescriptionSchema
      }
    });

    const text = response.text || '[]';
    const medications = JSON.parse(text);

    return NextResponse.json({ medications });
    
  } catch (error: any) {
    console.error('Error analyzing prescription:', error);
    return NextResponse.json({ 
      error: 'Failed to analyze prescription',
      details: error.message 
    }, { status: 500 });
  }
}
