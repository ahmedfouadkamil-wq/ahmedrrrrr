/*
# Fix article insert grant and add like/dislike reactions

1. Modified tables
- `articles`: new counters `likes_count` and `dislikes_count` (int, default 0), maintained
  exclusively by the reaction function so clients can never write them directly.
- Fix: INSERT grant on `approval_status` for authenticated — the column was missing from the
  earlier column-level INSERT list, which made every article save fail with
  "permission denied for table articles".

2. New tables
- `article_reactions`: one reaction per visitor per article.
  - `id` (uuid, primary key), `article_id` (uuid, FK → articles ON DELETE CASCADE),
    `visitor_id` (uuid, an anonymous id kept in the visitor's browser),
    `reaction` (text: 'like' or 'dislike'), `created_at`.
  - Unique constraint (article_id, visitor_id) guarantees one reaction per visitor.

3. Security
- `article_reactions` has RLS enabled with NO client grants: all reads and writes go through
  the SECURITY DEFINER `react_to_article` function, which validates the reaction value and
  the article's existence, and returns the fresh counts.
- `react_to_article` handles toggle semantics: same reaction again removes it, a different
  reaction switches it. It is callable by anon and authenticated (public reactions).
- `likes_count`/`dislikes_count` are readable through the existing articles SELECT grant but
  are not client-writable (no UPDATE grant on them).
- Also grants INSERT on `approval_status` to authenticated (the save fix above).

4. Important notes
- The reaction function recomputes both counters from the reactions table on every call, so
  they can never drift.
*/

ALTER TABLE public.articles
  ADD COLUMN IF NOT EXISTS likes_count integer NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS dislikes_count integer NOT NULL DEFAULT 0;

GRANT INSERT (approval_status) ON public.articles TO authenticated;

CREATE TABLE IF NOT EXISTS public.article_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  article_id uuid NOT NULL REFERENCES public.articles(id) ON DELETE CASCADE,
  visitor_id uuid NOT NULL,
  reaction text NOT NULL CHECK (reaction IN ('like', 'dislike')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT article_reactions_one_per_visitor UNIQUE (article_id, visitor_id)
);

ALTER TABLE public.article_reactions ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.react_to_article(
  p_article_id uuid,
  p_visitor_id uuid,
  p_reaction text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing text;
  v_action text;
  v_likes integer;
  v_dislikes integer;
BEGIN
  IF p_reaction NOT IN ('like', 'dislike') THEN RAISE EXCEPTION 'Invalid reaction'; END IF;
  IF p_visitor_id IS NULL THEN RAISE EXCEPTION 'Invalid visitor'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.articles WHERE id = p_article_id) THEN RAISE EXCEPTION 'Article not found'; END IF;

  SELECT reaction INTO v_existing
  FROM public.article_reactions
  WHERE article_id = p_article_id AND visitor_id = p_visitor_id;

  IF v_existing = p_reaction THEN
    DELETE FROM public.article_reactions WHERE article_id = p_article_id AND visitor_id = p_visitor_id;
    v_action := 'removed';
  ELSIF v_existing IS NOT NULL THEN
    UPDATE public.article_reactions SET reaction = p_reaction
    WHERE article_id = p_article_id AND visitor_id = p_visitor_id;
    v_action := 'switched';
  ELSE
    INSERT INTO public.article_reactions (article_id, visitor_id, reaction)
    VALUES (p_article_id, p_visitor_id, p_reaction);
    v_action := 'added';
  END IF;

  SELECT
    COUNT(*) FILTER (WHERE reaction = 'like'),
    COUNT(*) FILTER (WHERE reaction = 'dislike')
  INTO v_likes, v_dislikes
  FROM public.article_reactions
  WHERE article_id = p_article_id;

  UPDATE public.articles
  SET likes_count = v_likes, dislikes_count = v_dislikes
  WHERE id = p_article_id;

  RETURN jsonb_build_object('action', v_action, 'likes', v_likes, 'dislikes', v_dislikes, 'reaction', p_reaction);
END;
$$;

REVOKE EXECUTE ON FUNCTION public.react_to_article(uuid, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.react_to_article(uuid, uuid, text) TO anon, authenticated;
