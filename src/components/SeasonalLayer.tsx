import { useEffect, useMemo, useState } from 'react';
import { Snowflake, Flower2, Sun, Leaf, Pause, Play } from 'lucide-react';

type Season = 'winter' | 'spring' | 'summer' | 'autumn';

const seasonMeta: Record<Season, { label: string; icon: JSX.Element }> = {
  winter: { label: 'الشتاء', icon: <Snowflake size={15} /> },
  spring: { label: 'الربيع', icon: <Flower2 size={15} /> },
  summer: { label: 'الصيف', icon: <Sun size={15} /> },
  autumn: { label: 'الخريف', icon: <Leaf size={15} /> },
};

const STORAGE_KEY = 'image-news-season-effect';

const getSeason = (date: Date): Season => {
  const month = date.getMonth();
  if (month === 11 || month <= 1) return 'winter';
  if (month <= 4) return 'spring';
  if (month <= 7) return 'summer';
  return 'autumn';
};

const pieceCount = (season: Season) => (season === 'winter' ? 22 : 12);

const buildPieces = (season: Season) =>
  Array.from({ length: pieceCount(season) }, (_, index) => ({
    id: index,
    left: Math.random() * 100,
    size: season === 'winter' ? 6 + Math.random() * 10 : 10 + Math.random() * 10,
    duration: 9 + Math.random() * 12,
    delay: -Math.random() * 18,
    drift: (Math.random() - 0.5) * 160,
    glyph: season === 'winter' ? '❋' : season === 'spring' ? '❀' : season === 'summer' ? '✦' : '❦',
  }));

export function SeasonalLayer() {
  const season = useMemo(() => getSeason(new Date()), []);
  const [enabled, setEnabled] = useState(() => window.localStorage.getItem(STORAGE_KEY) !== 'off');
  const pieces = useMemo(() => (enabled ? buildPieces(season) : []), [enabled, season]);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
  }, [enabled]);

  return (
    <div className="seasonal-layer" aria-hidden={enabled}>
      <button
        onClick={() => setEnabled((value) => !value)}
        title={enabled ? `إيقاف تأثير ${seasonMeta[season].label}` : `معاينة تأثير ${seasonMeta[season].label}`}
        aria-label={enabled ? `إيقاف تأثير ${seasonMeta[season].label}` : `معاينة تأثير ${seasonMeta[season].label}`}
      >
        {enabled ? <Pause size={14} /> : <Play size={14} />}
      </button>
      {enabled && pieces.map((piece) => (
        <span
          key={piece.id}
          className={`season-piece ${season}`}
          style={{
            left: `${piece.left}%`,
            fontSize: `${piece.size}px`,
            animationDuration: `${piece.duration}s`,
            animationDelay: `${piece.delay}s`,
            ['--drift' as string]: `${piece.drift}px`,
          }}
        >
          {piece.glyph}
        </span>
      ))}
    </div>
  );
}
