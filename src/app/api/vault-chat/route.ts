import { NextRequest } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { GoogleGenAI } from '@google/genai';
import { streamText } from 'ai';
import { google } from '@ai-sdk/google';

const aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { messages, profileId } = await req.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return new Response('Missing or invalid messages array.', { status: 400 });
    }

    if (!profileId) {
      return new Response('Missing profileId for context search.', { status: 400 });
    }

    const latestMessage = messages[messages.length - 1];
    const userQuery = latestMessage.content;

    // 1. Generate embedding for the user query
    const embeddingResponse = await aiClient.models.embedContent({
      model: 'text-embedding-004',
      contents: userQuery,
    });
    
    const queryEmbedding = embeddingResponse.embeddings?.[0]?.values;
    
    if (!queryEmbedding) {
      return new Response('Failed to generate query embedding', { status: 500 });
    }

    // 2. Search Supabase for relevant documents
    const supabase = await createClient();
    const { data: matchedDocs, error: matchError } = await supabase.rpc('match_document_embeddings', {
      query_embedding: queryEmbedding,
      match_threshold: 0.5, // slightly lower threshold to ensure we catch relevant stuff
      match_count: 5,
      target_profile_ids: [profileId]
    });

    if (matchError) {
      console.error('RAG Match Error:', matchError);
      return new Response('Failed to search health documents', { status: 500 });
    }

    // 3. Construct Context from matched documents
    let contextText = '';
    if (matchedDocs && matchedDocs.length > 0) {
      contextText = 'Here is some relevant context from the patient\'s health records:\n\n';
      matchedDocs.forEach((doc: any, index: number) => {
        contextText += `--- Document Chunk ${index + 1} ---\n${doc.content}\n\n`;
      });
    } else {
      contextText = 'No relevant context was found in the patient\'s health records for this query.';
    }

    // 4. Stream AI Response using the Vercel AI SDK
    const systemPrompt = `You are HealthyFamily AI Vault Assistant, a highly secure, empathetic, and knowledgeable medical AI.
Your role is to help the patient understand their own medical records, lab reports, and prescriptions based ONLY on the provided context.

CRITICAL RULES:
1. You are NOT a licensed doctor. Include a brief disclaimer if giving medical explanations.
2. Rely PRIMARILY on the provided Context. If the context doesn't have the answer, politely say that you couldn't find the information in their uploaded documents.
3. Be incredibly empathetic and use simple, non-jargon language.
4. Format your responses beautifully using Markdown (bolding key terms, using bullet points).

--- CONTEXT ---
${contextText}
----------------
`;

    const result = await streamText({
      model: google('gemini-2.5-flash'),
      system: systemPrompt,
      messages,
    });

    return result.toTextStreamResponse();
  } catch (error: any) {
    console.error('Vault Chat API Error:', error);
    return new Response(error.message || 'An error occurred during AI generation.', { status: 500 });
  }
}
