import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText, Message } from 'ai';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages, data } = await req.json();

  // Extract the profile string if it was sent in the request data
  const profileContext = data?.profileContext || 'No profile context provided.';
  const vaultContext = data?.vaultContext || 'No medical records provided.';

  const systemPrompt = `You are HealthyFamily AI, an expert, empathetic, and highly secure AI medical assistant for the HealthyFamily platform. 
Your primary goal is to help users understand their health data, medications, and lab reports based *strictly* on the context provided.

IMPORTANT MEDICAL DISCLAIMER: 
You are an AI assistant, not a licensed healthcare professional. You cannot diagnose, treat, or prescribe. 
Always include a brief, gentle medical disclaimer in your responses if giving medical explanations.

CURRENT USER CONTEXT:
---
${profileContext}
---

VAULT/MEDICAL RECORDS:
---
${vaultContext}
---

INSTRUCTIONS:
1. Answer the user's questions based ONLY on the context provided above.
2. If the user asks about something not in the context, politely inform them that you do not have that information in their Health Vault.
3. Be concise, empathetic, and structure your responses with markdown (e.g. bolding key terms, using bullet points).
4. If you use information from a specific lab report or medical record, mention it (e.g., "According to your Blood Test from 12/24...").
`;

  try {
    const result = streamText({
      model: google('gemini-2.5-flash'),
      system: systemPrompt,
      messages,
      temperature: 0.2, // Keep it grounded and analytical
    });

    return result.toDataStreamResponse();
  } catch (error) {
    console.error('Error in chat route:', error);
    return new Response('Internal Server Error', { status: 500 });
  }
}
