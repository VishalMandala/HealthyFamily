'use server';

import { createClient } from '@/lib/supabase/server';
import { GoogleGenAI } from '@google/genai';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Basic text chunking function
function chunkText(text: string, maxChunkSize: number = 1000): string[] {
  // Split by double newlines (paragraphs)
  const paragraphs = text.split(/\n\s*\n/);
  const chunks: string[] = [];
  let currentChunk = '';

  for (const paragraph of paragraphs) {
    if (currentChunk.length + paragraph.length > maxChunkSize) {
      if (currentChunk) chunks.push(currentChunk.trim());
      currentChunk = paragraph + '\n\n';
    } else {
      currentChunk += paragraph + '\n\n';
    }
  }
  
  if (currentChunk) chunks.push(currentChunk.trim());
  return chunks;
}

export async function indexDocumentForRAG(documentId: string, profileId: string) {
  try {
    const supabase = await createClient();

    // 1. Fetch document metadata
    const { data: doc, error: docError } = await supabase
      .from('fhir_document_reference')
      .select('content_url, title')
      .eq('id', documentId)
      .single();

    if (docError || !doc) throw new Error('Document not found');

    // IDOR Check: Ensure the user actually has access to this profile
    const { data: hasAccess, error: accessError } = await supabase.rpc('check_profile_access', {
      target_profile_id: profileId
    });
    
    if (accessError || !hasAccess) {
      throw new Error('Unauthorized access to this document');
    }

    // 2. Fetch the file buffer using Storage SDK
    const { data: fileBlob, error: downloadError } = await supabase.storage
      .from('vault_files')
      .download(doc.content_url);

    if (downloadError || !fileBlob) throw new Error('Failed to download document file securely');

    const arrayBuffer = await fileBlob.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const base64Data = buffer.toString('base64');
    
    const ext = doc.content_url.split('.').pop()?.toLowerCase();
    let mimeType = 'application/pdf';
    if (['jpg', 'jpeg'].includes(ext || '')) mimeType = 'image/jpeg';
    else if (ext === 'png') mimeType = 'image/png';
    else if (ext === 'webp') mimeType = 'image/webp';

    // 3. Extract FULL TEXT using Gemini Flash
    const extractionPrompt = `
      You are an expert medical transcriptionist. Extract the full text from this document as accurately as possible. 
      Keep the structure intact where possible (use markdown for tables and lists).
      If it is a lab report, ensure all numbers and units are perfectly transcribed.
      Do not add any commentary, just output the transcribed text.
    `;

    const aiResponse = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: [
        { role: 'user', parts: [
          { text: extractionPrompt },
          {
            inlineData: {
              data: base64Data,
              mimeType: mimeType,
            }
          }
        ]}
      ]
    });

    const fullText = aiResponse.text;
    if (!fullText) throw new Error('Failed to extract text from document');

    // 4. Split into chunks
    const chunks = chunkText(`Document Title: ${doc.title}\n\n${fullText}`, 1500);

    // 5. Generate embeddings for each chunk
    const insertPayloads = [];
    
    // We can process chunks sequentially or in parallel batches
    for (const chunk of chunks) {
      if (!chunk.trim()) continue;
      
      const embeddingResponse = await ai.models.embedContent({
        model: 'text-embedding-004',
        contents: chunk,
      });
      
      const embedding = embeddingResponse.embeddings?.[0]?.values;
      if (!embedding) continue;

      insertPayloads.push({
        profile_id: profileId,
        document_id: documentId,
        content: chunk,
        embedding: embedding, // Supabase pgvector handles JS arrays natively
      });
    }

    if (insertPayloads.length === 0) throw new Error('No valid chunks generated');

    // 6. Save chunks and embeddings to DB
    const { error: insertError } = await supabase
      .from('health_document_embeddings')
      .insert(insertPayloads);

    if (insertError) throw new Error('Database insert failed: ' + insertError.message);

    // 7. Mark document as indexed
    await supabase
      .from('fhir_document_reference')
      .update({ is_indexed: true })
      .eq('id', documentId);

    return { success: true, chunksIndexed: insertPayloads.length };
  } catch (error: any) {
    console.error('RAG Indexing Error:', error);
    return { success: false, error: error.message || 'Failed to index document for RAG' };
  }
}
