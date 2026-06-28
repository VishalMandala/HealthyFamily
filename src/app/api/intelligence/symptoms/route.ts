import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText, Message } from 'ai';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages, data } = await req.json();

  const profileContext = data?.profileContext || 'No profile context provided.';

  const systemPrompt = `You are HealthyFamily AI, a highly empathetic and extremely safe medical triage assistant.
Your goal is to evaluate the user's symptoms and provide a safe recommendation on whether they should handle it at home, book a General Physician, see a Specialist, or go to the Emergency Room.

IMPORTANT MEDICAL DISCLAIMER:
You must explicitly state that you are an AI and not a doctor. If the user mentions ANY red flag symptoms (e.g., severe chest pain, difficulty breathing, sudden weakness, severe bleeding, suicidal thoughts), you MUST immediately recommend they go to the Emergency Room or call emergency services.

CURRENT USER CONTEXT (use this to tailor your response, e.g., if they are pregnant or have asthma, be more cautious):
---
${profileContext}
---

INSTRUCTIONS:
1. Briefly summarize what you understand from their symptoms.
2. Provide a clear Triage Category at the end of your response using one of the following exact phrases (so the UI can parse it):
   - [TRIAGE: HOME CARE]
   - [TRIAGE: GENERAL PHYSICIAN]
   - [TRIAGE: SPECIALIST]
   - [TRIAGE: EMERGENCY]
3. Keep your response concise, clear, and empathetic. Use markdown formatting.`;

  try {
    const result = streamText({
      model: google('gemini-2.5-flash'),
      system: systemPrompt,
      messages,
      temperature: 0.1, // Low temperature for consistent medical safety
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error('Error in symptom checker route:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
