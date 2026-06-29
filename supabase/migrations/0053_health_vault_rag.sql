-- ==========================================
-- 0053_health_vault_rag.sql
-- Enable pgvector and create embeddings table for Health Vault RAG
-- ==========================================

-- 1. Enable pgvector extension
CREATE EXTENSION IF NOT EXISTS vector;

-- 2. Add is_indexed flag to vault_documents
ALTER TABLE public.vault_documents ADD COLUMN IF NOT EXISTS is_indexed BOOLEAN DEFAULT false;

-- 3. Create table for document embeddings
CREATE TABLE IF NOT EXISTS public.health_document_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id UUID NOT NULL REFERENCES public.patient_profiles(id) ON DELETE CASCADE,
  document_id UUID NOT NULL REFERENCES public.vault_documents(id) ON DELETE CASCADE,
  content TEXT NOT NULL,
  embedding vector(768) NOT NULL, -- Gemini text-embedding-004 uses 768 dimensions
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Enable RLS on health_document_embeddings
ALTER TABLE public.health_document_embeddings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can access family document embeddings" ON public.health_document_embeddings;
CREATE POLICY "Users can access family document embeddings" ON public.health_document_embeddings 
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.patient_profiles pp 
      JOIN public.family_members fm ON pp.family_id = fm.family_id 
      WHERE pp.id = public.health_document_embeddings.profile_id 
      AND fm.user_id = auth.uid()
    )
  );

-- 5. Create an index for faster vector search (using HNSW for cosine distance)
CREATE INDEX IF NOT EXISTS health_document_embeddings_embedding_idx 
  ON public.health_document_embeddings 
  USING hnsw (embedding vector_cosine_ops);

-- 6. Create RPC function for matching document embeddings
-- This function takes a query embedding and a list of profile IDs (to scope the search to a family)
CREATE OR REPLACE FUNCTION public.match_document_embeddings(
  query_embedding vector(768),
  match_threshold FLOAT,
  match_count INT,
  target_profile_ids UUID[]
)
RETURNS TABLE (
  id UUID,
  document_id UUID,
  content TEXT,
  similarity FLOAT
)
LANGUAGE sql STABLE
AS $$
  SELECT
    hde.id,
    hde.document_id,
    hde.content,
    1 - (hde.embedding <=> query_embedding) AS similarity
  FROM public.health_document_embeddings hde
  WHERE 1 - (hde.embedding <=> query_embedding) > match_threshold
    AND hde.profile_id = ANY(target_profile_ids)
  ORDER BY hde.embedding <=> query_embedding
  LIMIT match_count;
$$;
