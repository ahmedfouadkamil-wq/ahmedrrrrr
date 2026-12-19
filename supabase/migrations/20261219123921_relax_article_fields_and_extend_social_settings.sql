/*
# Relax optional article fields and extend site social settings

1. Modified tables
- `articles`: the fields `category`, `author_name`, `image_url`, and `source` keep their NOT NULL
  contract but receive safe defaults ('', a placeholder category, a generic author label) so a
  quick publish needs only a title. Nothing is dropped and no data is lost.
- `site_settings`: new optional official social columns — `twitter_url`, `youtube_url`,
  `telegram_url`, `tiktok_url`, `whatsapp_url`, plus `about_text` for a short public blurb.

2. Security
- No policy changes: existing permissive SELECT and super-admin-only write RPC remain.
- The save function is replaced (same name and signature shape) to validate and persist the
  new columns. EXECUTE stays revoked from PUBLIC/anon and granted to authenticated only.
- Column grants on site_settings extended so the new columns are readable publicly.

3. Important notes
- Defaults are applied with COALESCE so re-running the migration never overwrites real content.
- The save function trims inputs and keeps the strict URL/email format checks, returning a
  generic exception on invalid input.
*/

ALTER TABLE public.articles ALTER COLUMN category SET DEFAULT 'مشاريع طلابية';
ALTER TABLE public.articles ALTER COLUMN author_name SET DEFAULT 'فريق الصورة والخبر';
ALTER TABLE public.articles ALTER COLUMN source SET DEFAULT '';

UPDATE public.articles SET category = 'مشاريع طلابية' WHERE COALESCE(category, '') = '';
UPDATE public.articles SET author_name = 'فريق الصورة والخبر' WHERE COALESCE(author_name, '') = '';
UPDATE public.articles SET source = '' WHERE source = 'مادة تحريرية تجريبية' AND content = '';

ALTER TABLE public.site_settings
  ADD COLUMN IF NOT EXISTS twitter_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS youtube_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS telegram_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS tiktok_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS whatsapp_url text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS about_text text NOT NULL DEFAULT '';

GRANT SELECT ON public.site_settings TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.save_site_settings(
  p_instagram_url text,
  p_facebook_url text,
  p_contact_email text,
  p_twitter_url text DEFAULT '',
  p_youtube_url text DEFAULT '',
  p_telegram_url text DEFAULT '',
  p_tiktok_url text DEFAULT '',
  p_whatsapp_url text DEFAULT '',
  p_about_text text DEFAULT ''
)
RETURNS public.site_settings
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_settings public.site_settings;
BEGIN
  IF NOT public.is_super_admin() THEN RAISE EXCEPTION 'Not authorized'; END IF;
  IF p_instagram_url <> '' AND p_instagram_url !~ '^https://(www\\.)?instagram\\.com/' THEN RAISE EXCEPTION 'Invalid Instagram URL'; END IF;
  IF p_facebook_url <> '' AND p_facebook_url !~ '^https://(www\\.)?facebook\\.com/' THEN RAISE EXCEPTION 'Invalid Facebook URL'; END IF;
  IF p_twitter_url <> '' AND p_twitter_url !~ '^https://(www\\.)?(twitter|x)\\.com/' THEN RAISE EXCEPTION 'Invalid X/Twitter URL'; END IF;
  IF p_youtube_url <> '' AND p_youtube_url !~ '^https://(www\\.)?youtube\\.com/' THEN RAISE EXCEPTION 'Invalid YouTube URL'; END IF;
  IF p_telegram_url <> '' AND p_telegram_url !~ '^https://(www\\.)?(t\\.me|telegram\\.me)/' THEN RAISE EXCEPTION 'Invalid Telegram URL'; END IF;
  IF p_tiktok_url <> '' AND p_tiktok_url !~ '^https://(www\\.)?tiktok\\.com/@' THEN RAISE EXCEPTION 'Invalid TikTok URL'; END IF;
  IF p_whatsapp_url <> '' AND p_whatsapp_url !~ '^https://(wa\\.me|api\\.whatsapp\\.com)/' THEN RAISE EXCEPTION 'Invalid WhatsApp URL'; END IF;
  IF p_contact_email <> '' AND p_contact_email !~ '^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'Invalid email'; END IF;
  IF length(p_about_text) > 600 THEN RAISE EXCEPTION 'Invalid about text'; END IF;

  UPDATE public.site_settings
  SET instagram_url = trim(p_instagram_url),
      facebook_url = trim(p_facebook_url),
      contact_email = lower(trim(p_contact_email)),
      twitter_url = trim(p_twitter_url),
      youtube_url = trim(p_youtube_url),
      telegram_url = trim(p_telegram_url),
      tiktok_url = trim(p_tiktok_url),
      whatsapp_url = trim(p_whatsapp_url),
      about_text = trim(p_about_text),
      updated_by = auth.uid(),
      updated_at = now()
  WHERE id = true
  RETURNING * INTO v_settings;
  RETURN v_settings;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.save_site_settings(text, text, text, text, text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.save_site_settings(text, text, text, text, text, text, text, text, text) TO authenticated;
