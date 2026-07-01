-- ==========================================
-- 0071_consent_purge_trigger.sql
-- Tier 1: DPDP Consent Withdrawal Purge Trigger
-- ==========================================

-- Function to automatically purge AI embeddings when consent is withdrawn
CREATE OR REPLACE FUNCTION public.purge_embeddings_on_consent_withdrawal()
RETURNS TRIGGER AS $$
BEGIN
    -- If AI processing consent is withdrawn or deleted, purge embeddings
    IF (NEW.purpose = 'ai_processing' AND (NEW.status = 'withdrawn' OR NEW.status = 'deleted')) THEN
        DELETE FROM public.health_document_embeddings WHERE profile_id = NEW.profile_id;
        
        -- Also log the automated purge in the audit log
        INSERT INTO public.dpdp_audit_log (
            profile_id, actor_user_id, action, resource_type, metadata
        ) VALUES (
            NEW.profile_id, NULL, 'delete', 'health_document_embeddings', '{"reason": "Consent withdrawn automated purge"}'::jsonb
        );
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to fire on consent ledger update
CREATE TRIGGER trg_purge_embeddings_on_consent_withdrawal
AFTER UPDATE ON public.dpdp_consent_ledger
FOR EACH ROW
WHEN (OLD.status = 'active' AND (NEW.status = 'withdrawn' OR NEW.status = 'deleted'))
EXECUTE FUNCTION public.purge_embeddings_on_consent_withdrawal();
