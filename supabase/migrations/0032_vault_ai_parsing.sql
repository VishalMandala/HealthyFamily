-- ==========================================
-- 0032_vault_ai_parsing.sql
-- Add is_parsed flag to vault_documents
-- ==========================================

ALTER TABLE public.vault_documents
ADD COLUMN IF NOT EXISTS is_parsed BOOLEAN DEFAULT false;
