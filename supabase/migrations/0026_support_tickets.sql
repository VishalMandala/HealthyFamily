-- Create support_tickets table
CREATE TABLE IF NOT EXISTS public.support_tickets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    family_id UUID NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
    subject TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in-progress', 'resolved', 'closed')),
    priority TEXT NOT NULL DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;

-- Families can view their own tickets
CREATE POLICY "Families can view their own tickets"
ON public.support_tickets FOR SELECT
USING (family_id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid()));

-- Families can create their own tickets
CREATE POLICY "Families can create their own tickets"
ON public.support_tickets FOR INSERT
WITH CHECK (family_id IN (SELECT family_id FROM public.family_members WHERE user_id = auth.uid()));

-- Add to publication for realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets;


