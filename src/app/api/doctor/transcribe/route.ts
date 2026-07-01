import { NextResponse } from 'next/server';
import { GoogleGenAI, Type, Schema } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const transcribeSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reason: { type: Type.STRING, description: "The patient's chief complaint or reason for visit" },
    diagnosis: { type: Type.STRING, description: "The diagnosed condition" },
    notes: { type: Type.STRING, description: "Detailed clinical notes in SOAP format (Subjective, Objective, Assessment, Plan)" },
    prescriptions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          dosage: { type: Type.STRING },
          frequency: { type: Type.STRING },
          duration: { type: Type.STRING }
        },
        required: ["name", "dosage", "frequency", "duration"]
      }
    },
    tests: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          name: { type: Type.STRING },
          type: { type: Type.STRING },
          notes: { type: Type.STRING }
        },
        required: ["name", "type", "notes"]
      }
    }
  },
  required: ["reason", "diagnosis", "notes", "prescriptions", "tests"]
};

export async function POST(req: Request) {
  try {
    const { audioData, mimeType } = await req.json();

    if (!audioData) {
      return NextResponse.json({ success: false, error: "No audio data provided" }, { status: 400 });
    }

    // audioData arrives as a data URL: "data:audio/webm;base64,....."
    // We need to strip the prefix to get the raw base64 string
    const base64String = audioData.includes('base64,') ? audioData.split('base64,')[1] : audioData;
    const finalMimeType = mimeType || 'audio/webm';

    const prompt = `
      You are an expert medical AI scribe.
      Listen to the following audio recording of a consultation between a doctor and a patient.
      Transcribe the conversation, extract the medical entities, and output structured clinical notes.
      Ensure the notes are organized in a standard SOAP format (Subjective, Objective, Assessment, Plan).
      Extract any mentioned medications into the prescriptions array, and any ordered tests into the tests array.
      If the audio is silent or irrelevant, return empty but valid structured data.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-1.5-flash',
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            {
              inlineData: {
                data: base64String,
                mimeType: finalMimeType
              }
            }
          ]
        }
      ],
      config: {
        responseMimeType: 'application/json',
        responseSchema: transcribeSchema,
        temperature: 0.1,
      }
    });

    const structuredNotes = JSON.parse(response.text || '{}');

    return NextResponse.json({
      success: true,
      structuredNotes
    });
  } catch (error: any) {
    console.error('Transcription error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
