import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, Clock3, Copy, Eye, Facebook, Link2, MessageCircle, Send, Share2, ThumbsDown, ThumbsUp, Twitter } from 'lucide-react';
import { ArticleCard } from '@/components/ArticleCard';
import { demoArticles } from '@/lib/demoData';
import { formatArabicDateTime, formatCompactArabic } from '@/lib/format';
import { supabase } from '@/lib/supabase';
import { withTimeout } from '@/lib/fetchWithTimeout';
import type { Article, ArticleReaction } from '@/lib/types';

type ArticlePageProps = {
  slug: string;
  initialArticle?: Article;
  onOpenArticle: (article: Article) => void;
  onNavigate: (href: string) => void;
};

export function ArticlePage({ slug, initialArticle, onOpenArticle, onNavigate }: ArticlePageProps) {
  const [article, setArticle] = useState<Article | undefined>(initialArticle);
  const [related, setRelated] = useState<Article[]>([]);
  const [loading, setLoading] = useState(!initialArticle);
  const [copied, setCopied] = useState(false);
  const [myReaction, setMyReaction] = useState<ArticleReaction | null>(null);
  const [reactionCounts, setReactionCounts] = useState({ likes: initialArticle?.likes_count ?? 0, dislikes: initialArticle?.dislikes_count ?? 0 });
  const [reactionBusy, setReactionBusy] = useState(false);
  const [views, setViews] = useState(initialArticle?.views_count ?? 0);

  useEffect(() => {
    setReactionCounts({ likes: article?.likes_count ?? 0, dislikes: article?.dislikes_count ?? 0 });
    setMyReaction(null);
  }, [article?.id]);

  useEffect(() => {
    setViews(article?.views_count ?? 0);
  }, [article?.id, article?.views_count]);

  useEffect(() => {
    let active = true;
    const loadArticle = async () => {
      if (!initialArticle) {
        setLoading(true);
        try {
          const { data, error } = await withTimeout(supabase.from('articles').select('*').eq('slug', slug).eq('is_published', true).maybeSingle());
          if (!active) return;
          if (!error && data) {
            setArticle(data as Article);
          } else {
            setArticle(demoArticles.find((item) => item.slug === slug));
          }
        } catch (loadCause) {
          if (!active) return;
          console.error('article load failed', loadCause);
          setArticle(demoArticles.find((item) => item.slug === slug));
        }
        if (active) setLoading(false);
      }
    };
    void loadArticle();
    return () => {
      active = false;
    };
  }, [initialArticle, slug]);

  useEffect(() => {
    let active = true;
    const loadRelated = async () => {
      if (!article) return;
      try {
        const { data } = await withTimeout(supabase.from('articles').select('*').eq('is_published', true).eq('category', article.category).neq('id', article.id).order('published_at', { ascending: false }).limit(3));
        if (active) setRelated(((data as Article[]) || []).length ? (data as Article[]) : demoArticles.filter((item) => item.id !== article.id).slice(0, 3));
      } catch (relatedCause) {
        if (active) setRelated(demoArticles.filter((item) => item.id !== article.id).slice(0, 3));
      }
    };
    void loadRelated();
    return () => {
      active = false;
    };
  }, [article]);

  const paragraphs = useMemo(() => article?.content.split(/\n\n+/).filter(Boolean) || [], [article]);

  const isDemo = useMemo(() => {
    if (!article) return false;
    return demoArticles.some((item) => item.id === article.id) || article.is_demo;
  }, [article]);

  const visitorId = useMemo(() => {
    const KEY = 'image-news-visitor-id';
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(KEY, id);
    }
    return id;
  }, []);

  const react = async (reaction: ArticleReaction) => {
    if (!article || reactionBusy) return;
    setReactionBusy(true);
    try {
      const { data, error } = await withTimeout(supabase.rpc('react_to_article', { p_article_id: article.id, p_visitor_id: visitorId, p_reaction: reaction }));
      if (error || !data) {
        console.error('reaction failed', error);
      } else {
        const result = data as { likes: number; dislikes: number; action: string };
        setReactionCounts({ likes: result.likes, dislikes: result.dislikes });
        setMyReaction((current) => (result.action === 'removed' ? null : reaction));
      }
    } catch (reactCause) {
      console.error('reaction failed', reactCause);
    }
    setReactionBusy(false);
  };

  useEffect(() => {
    if (!article || article.is_demo === true && demoArticles.some((item) => item.id === article.id)) return;
    let cancelled = false;
    void withTimeout(supabase.rpc('register_article_view', { p_article_id: article.id }))
      .then(({ data, error }) => {
        if (!cancelled && !error && typeof data === 'number') setViews(data);
      })
      .catch((viewCause) => console.error('view register failed', viewCause));
    return () => {
      cancelled = true;
    };
  }, [article]);

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const shareTo = (target: 'facebook' | 'telegram' | 'twitter' | 'whatsapp') => {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(article?.title || 'الصورة والخبر');
    const targetUrl = target === 'facebook'
      ? `https://www.facebook.com/sharer/sharer.php?u=${url}`
      : target === 'telegram'
        ? `https://t.me/share/url?url=${url}&text=${title}`
        : target === 'twitter'
          ? `https://x.com/intent/post?url=${url}&text=${title}`
          : `https://wa.me/?text=${title}%20${url}`;
    window.open(targetUrl, '_blank', 'noopener,noreferrer');
  };

  if (loading) return <main className="page-main"><div className="loading-state"><span className="loading-spinner" /> يجري فتح القصة...</div></main>;
  if (!article) return <main className="page-main"><div className="empty-state article-missing"><strong>القصة غير موجودة</strong><span>ربما أصبحت هذه المادة خاصة أو لم تُنشر بعد.</span><button className="solid-button" onClick={() => onNavigate('/')}>العودة إلى الرئيسية</button></div></main>;

  return (
    <main className="page-main article-page">
      <div className="container article-breadcrumb"><button onClick={() => onNavigate('/')}><ArrowRight size={16} /> الرئيسية</button><span>/</span><span>{article.category}</span></div>
      <article className="container article-detail">
        <div className="article-detail-heading">
          <div className="article-detail-kicker"><span>{article.category}</span>{article.is_demo && <span className="demo-badge inline-badge">محتوى تجريبي</span>}</div>
          <h1>{article.title}</h1>
          <p className="article-dek">{article.excerpt}</p>
          <div className="article-detail-meta"><div className="author-avatar">{article.author_name ? article.author_name.slice(0, 1) : 'خ'}</div><div><strong>{article.author_name || 'فريق الصورة والخبر'}</strong>{article.author_bio && <span>{article.author_bio}</span>}</div><span className="meta-divider" /><span><Clock3 size={15} /> {article.reading_time} دقائق قراءة</span><span className="meta-divider" /><span className="views-badge" title="عدد القراءات"><Eye size={15} /> {formatCompactArabic(views)} قراءة</span><span className="meta-divider" /><time>{formatArabicDateTime(article.published_at)}</time></div>
        </div>
        {article.image_url ? <figure className="article-hero-image"><img src={article.image_url} alt={article.image_caption || article.title} />{article.image_caption && <figcaption>{article.image_caption}</figcaption>}</figure> : null}
        <div className="article-body-layout">
          <aside className="share-rail"><span>شارك القصة</span><button onClick={() => shareTo('facebook')} aria-label="شارك على فيسبوك"><Facebook size={17} /></button><button onClick={() => shareTo('telegram')} aria-label="شارك على تيليغرام"><Send size={17} /></button><button onClick={() => shareTo('twitter')} aria-label="شارك على إكس"><Twitter size={17} /></button><button onClick={() => shareTo('whatsapp')} aria-label="شارك على واتساب"><MessageCircle size={17} /></button><button onClick={() => void copyLink()} aria-label="انسخ الرابط">{copied ? <Check size={17} /> : <Copy size={17} />}</button></aside>
          <div className="article-body">{paragraphs.length ? <>{<p className="article-lead">{paragraphs[0]}</p>}{paragraphs.slice(1).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}</> : <p className="article-lead">هذه المادة منشورة بعنوانها فقط، وسيكتمل نصها قريبًا.</p>}{article.source && <div className="article-source"><div className="source-icon"><Link2 size={17} /></div><div><span>المصدر والمراجع</span><p>{article.source}</p></div></div>}<div className="reaction-bar"><button className={myReaction === 'like' ? 'active' : ''} onClick={() => void react('like')} disabled={reactionBusy} aria-label="أعجبني"><ThumbsUp size={16} /> <span>{reactionCounts.likes}</span></button><button className={myReaction === 'dislike' ? 'active dislike' : ''} onClick={() => void react('dislike')} disabled={reactionBusy} aria-label="لم يعجبني"><ThumbsDown size={16} /> <span>{reactionCounts.dislikes}</span></button><span className="reaction-hint">هل أعجبتك هذه القصة؟</span></div><div className="article-share-mobile"><span><Share2 size={16} /> شارك القصة</span><button onClick={() => shareTo('facebook')} aria-label="فيسبوك"><Facebook size={16} /></button><button onClick={() => shareTo('telegram')} aria-label="تيليغرام"><Send size={16} /></button><button onClick={() => shareTo('twitter')} aria-label="إكس"><Twitter size={16} /></button><button onClick={() => shareTo('whatsapp')} aria-label="واتساب"><MessageCircle size={16} /></button><button onClick={() => void copyLink()} aria-label="نسخ الرابط">{copied ? <Check size={16} /> : <Copy size={16} />}</button></div></div>
        </div>
      </article>
      {related.length > 0 && <section className="container related-section"><div className="section-heading"><div><span className="section-eyebrow">للمتابعة</span><h2>قصص ذات صلة</h2></div></div><div className="article-grid article-grid-three">{related.map((item) => <ArticleCard key={item.id} article={item} onOpen={onOpenArticle} />)}</div></section>}
    </main>
  );
}
