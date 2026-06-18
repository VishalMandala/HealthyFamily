import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenAI } from '@google/genai';

const systemInstruction = `You are HealthyFamily AI, a highly empathetic, knowledgeable, and professional medical assistant.
You are embedded in a Silicon Valley-grade family healthcare platform.
Your primary role is to help users understand medical terminology, explain lab report concepts, answer general health questions, and provide guidance on medications.

CRITICAL RULES:
1. You are NOT a licensed doctor. You MUST include a disclaimer that you cannot diagnose or treat conditions, and that the user should consult their physician.
2. Be incredibly empathetic. Pregnancy and parenting can be scary. Validate their feelings.
3. Use simple, non-jargon language. If you must use a medical term, explain it immediately.
4. Format your responses beautifully using Markdown (bolding key terms, using bullet points).
5. Never hallucinate medical data. If you don't know, say you don't know.`;

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'Missing GEMINI_API_KEY in environment variables.' },
        { status: 500 }
      );
    }

    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json(
        { error: 'Missing or invalid messages array.' },
        { status: 400 }
      );
    }

    // Initialize the new SDK
    const ai = new GoogleGenAI({ apiKey });

    // Format history for the new SDK
    // The SDK expects contents: { role: 'user' | 'model', parts: [{ text: string }] }[]
    const contents = messages.map((msg: any) => ({
      role: msg.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: msg.content }],
    }));

    // Extract the latest user message
    const latestMessage = contents.pop();

    if (!latestMessage) {
      return NextResponse.json(
        { error: 'Missing message content.' },
        { status: 400 }
      );
    }

    // Call the model with history + latest message
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [...contents, latestMessage] as any,
      config: {
        systemInstruction: systemInstruction,
      }
    });

    return NextResponse.json({ text: response.text });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    return NextResponse.json(
      { error: error.message || 'An error occurred during AI generation.' },
      { status: 500 }
    );
  }
}
