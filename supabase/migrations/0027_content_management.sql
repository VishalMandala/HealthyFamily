-- Create content_articles table
CREATE TABLE IF NOT EXISTS public.content_articles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    category TEXT NOT NULL CHECK (category IN ('health_tips', 'faq', 'platform_updates', 'guides')),
    content TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'archived')),
    author_id UUID REFERENCES public.users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.content_articles ENABLE ROW LEVEL SECURITY;

-- Anyone authenticated can read published articles
CREATE POLICY "Anyone can read published articles"
ON public.content_articles FOR SELECT
USING (status = 'published');

-- Admins can read, insert, update, delete all articles (handled via service role in actions)
-- but we can add a policy just in case:
CREATE POLICY "Admins have full access to articles"
ON public.content_articles FOR ALL
USING (auth.uid() IN (SELECT id FROM public.users WHERE is_admin = true));

-- Add to publication for realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.content_articles;
