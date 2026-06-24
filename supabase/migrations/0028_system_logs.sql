-- Create system_logs table
CREATE TABLE IF NOT EXISTS public.system_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level TEXT NOT NULL CHECK (level IN ('info', 'warning', 'error', 'critical')),
    service TEXT NOT NULL,
    message TEXT NOT NULL,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.system_logs ENABLE ROW LEVEL SECURITY;

-- Only Admins can view or delete logs (via Service Role)
-- but we can add a policy just in case for UI queries
CREATE POLICY "Admins have full access to logs"
ON public.system_logs FOR ALL
USING (auth.uid() IN (SELECT id FROM public.users WHERE is_admin = true));

-- Add to publication for realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.system_logs;
