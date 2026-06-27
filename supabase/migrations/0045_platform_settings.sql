-- Add platform_settings table
CREATE TABLE IF NOT EXISTS public.platform_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_by UUID REFERENCES public.users(id) ON DELETE SET NULL
);

-- RLS Policies
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Settings are viewable by everyone"
    ON public.platform_settings FOR SELECT
    USING (true);

-- Only admins can modify settings (bypassed by service role anyway, but good practice)
CREATE POLICY "Admins can modify settings"
    ON public.platform_settings FOR ALL
    USING (
        EXISTS (
            SELECT 1 FROM public.users
            WHERE users.id = auth.uid() AND users.is_admin = true
        )
    );

-- Insert default settings
INSERT INTO public.platform_settings (key, value, description)
VALUES 
    ('maintenance_mode', 'false'::jsonb, 'Enable maintenance mode to block non-admin users'),
    ('ai_features_enabled', 'true'::jsonb, 'Toggle global AI features (chat, parsing)'),
    ('max_family_size', '5'::jsonb, 'Maximum number of members per family'),
    ('support_email', '"support@healthyfamily.com"'::jsonb, 'Global support email address')
ON CONFLICT (key) DO NOTHING;
