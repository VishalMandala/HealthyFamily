import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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
      
      Return ONLY a JSON array of objects. Do not include any markdown formatting or explanation.
      
      Each object must match this interface:
      {
        "name": "Name of the medication (e.g., Metformin)",
        "dosage": "Dosage (e.g., 500mg)",
        "frequency": "How often to take it (e.g., Twice daily)",
        "timesOfDay": ["morning", "afternoon", "evening", "night"] // Select all that apply based on frequency/instructions
      }
      
      If the image is not a prescription or no medications are found, return an empty array: []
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
