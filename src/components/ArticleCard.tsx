import { ArrowUpLeft, Clock3, Eye } from 'lucide-react';
import type { Article } from '@/lib/types';
import { formatArabicDate, formatCompactArabic } from '@/lib/format';

type ArticleCardProps = {
  article: Article;
  onOpen: (article: Article) => void;
  variant?: 'standard' | 'horizontal' | 'minimal';
};

export function ArticleCard({ article, onOpen, variant = 'standard' }: ArticleCardProps) {
  if (variant === 'minimal') {
    return (
      <button className="minimal-story" onClick={() => onOpen(article)}>
        <span className="minimal-story-index">{article.title.slice(0, 1)}</span>
        <span className="minimal-story-copy">
          <small>{article.category}</small>
          <strong>{article.title}</strong>
          <span><Clock3 size={13} /> {article.reading_time} دقائق قراءة · <Eye size={13} /> {formatCompactArabic(article.views_count ?? 0)}</span>
        </span>
        <ArrowUpLeft size={18} className="minimal-story-arrow" />
      </button>
    );
  }

  return (
    <article className={`article-card article-card-${variant}`}>
      <button className="article-card-image-button article-card-image-empty" onClick={() => onOpen(article)} aria-label={`اقرأ: ${article.title}`}>
        {article.image_url ? <img src={article.image_url} alt={article.image_caption || article.title} loading="lazy" /> : <span className="image-fallback-mark"><ArrowUpLeft size={26} /></span>}
        {article.is_demo && <span className="demo-badge">تجريبي</span>}
      </button>
      <div className="article-card-body">
        <div className="article-card-meta"><span>{article.category}</span><time>{formatArabicDate(article.published_at)}</time></div>
        <button className="article-card-title" onClick={() => onOpen(article)}>{article.title}</button>
        <p>{article.excerpt}</p>
        <div className="article-card-footer">
          <span>{article.author_name}</span>
          <span className="reading-time"><Clock3 size={13} /> {article.reading_time} دقائق · <Eye size={13} /> {formatCompactArabic(article.views_count ?? 0)}</span>
        </div>
      </div>
    </article>
  );
}
