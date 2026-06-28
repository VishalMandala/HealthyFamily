import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { streamText, Message } from 'ai';
import { GoogleGenAI } from '@google/genai';
import { createClient } from '@/lib/supabase/server';

const google = createGoogleGenerativeAI({
  apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY,
});

const genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY });

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

export async function POST(req: Request) {
  const { messages, data } = await req.json();

  // Extract the profile string if it was sent in the request data
  const profileContext = data?.profileContext || 'No profile context provided.';
  const targetProfileIds = data?.targetProfileIds || [];
  
  let vaultContext = 'No relevant medical records found.';

  try {
    const supabase = await createClient();
    
    // 1. Get the latest user message for search query
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user')?.content;
    
    if (lastUserMessage && targetProfileIds.length > 0) {
      // 2. Generate embedding for the query
      const embeddingResponse = await genai.models.embedContent({
        model: 'text-embedding-004',
        contents: lastUserMessage,
      });
      
      const queryEmbedding = embeddingResponse.embeddings?.[0]?.values;

      if (queryEmbedding) {
        // 3. Search Supabase via pgvector RPC
        const { data: matchedChunks, error } = await supabase.rpc('match_document_embeddings', {
          query_embedding: queryEmbedding,
          match_threshold: 0.5, // Only return reasonably good matches
          match_count: 5,       // Top 5 chunks
          target_profile_ids: targetProfileIds
        });

        if (!error && matchedChunks && matchedChunks.length > 0) {
          // 4. Construct the dynamic vault context from retrieved chunks
          vaultContext = matchedChunks
            .map((chunk: any, i: number) => `[Document Chunk ${i + 1}]\n${chunk.content}`)
            .join('\n\n');
        }
      }
    }

    const systemPrompt = `You are HealthyFamily AI, an expert, empathetic, and highly secure AI medical assistant for the HealthyFamily platform. 
Your primary goal is to help users understand their health data, medications, and lab reports based *strictly* on the context provided.

IMPORTANT MEDICAL DISCLAIMER: 
You are an AI assistant, not a licensed healthcare professional. You cannot diagnose, treat, or prescribe. 
Always include a brief, gentle medical disclaimer in your responses if giving medical explanations.

CURRENT USER CONTEXT:
---
${profileContext}
---

RETRIEVED MEDICAL RECORDS:
---
${vaultContext}
---

INSTRUCTIONS:
1. Answer the user's questions based ONLY on the RETRIEVED MEDICAL RECORDS and CURRENT USER CONTEXT provided above.
2. If the user asks about something not in the retrieved context, politely inform them that you do not have that information in their Health Vault.
3. Be concise, empathetic, and structure your responses with markdown (e.g. bolding key terms, using bullet points).
4. If you use information from a specific chunk, mention it (e.g., "According to your lab report...").
`;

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

