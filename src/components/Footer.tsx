import { ArrowUpLeft, Facebook, Instagram, Mail, Send, Twitter, Youtube, Music2, MessageCircle } from 'lucide-react';
import { Brand } from '@/components/Brand';
import type { SiteSettings } from '@/lib/types';

type FooterProps = {
  onNavigate: (href: string) => void;
  settings?: SiteSettings | null;
};

export function Footer({ onNavigate, settings }: FooterProps) {
  const email = settings?.contact_email?.trim() || '';
  const about = settings?.about_text?.trim();

  const socials = [
    { key: 'facebook', label: 'فيسبوك', href: settings?.facebook_url?.trim(), icon: <Facebook size={17} /> },
    { key: 'instagram', label: 'إنستغرام', href: settings?.instagram_url?.trim(), icon: <Instagram size={17} /> },
    { key: 'twitter', label: 'إكس (تويتر)', href: settings?.twitter_url?.trim(), icon: <Twitter size={17} /> },
    { key: 'youtube', label: 'يوتيوب', href: settings?.youtube_url?.trim(), icon: <Youtube size={17} /> },
    { key: 'telegram', label: 'تيليغرام', href: settings?.telegram_url?.trim(), icon: <Send size={17} /> },
    { key: 'tiktok', label: 'تيك توك', href: settings?.tiktok_url?.trim(), icon: <Music2 size={17} /> },
    { key: 'whatsapp', label: 'واتساب', href: settings?.whatsapp_url?.trim(), icon: <MessageCircle size={17} /> },
  ].filter((social) => social.href);

  return (
    <footer className="site-footer">
      <div className="footer-grid container">
        <div className="footer-brand-column">
          <Brand />
          <p>{about || 'منصة طلابية مستقلة تحتفي بأقلام ومواهب طلبة الإعلام الرقمي في جامعة ديالى.'}</p>
          {socials.length > 0 && (
            <div className="social-links" aria-label="حسابات التواصل الاجتماعي">
              {socials.map((social) => (
                <a key={social.key} href={social.href} target="_blank" rel="noreferrer" aria-label={social.label}>{social.icon}</a>
              ))}
              {email && <a href={`mailto:${email}`} aria-label="البريد الإلكتروني"><Mail size={17} /></a>}
            </div>
          )}
        </div>
        <div>
          <span className="footer-label">استكشف</span>
          <div className="footer-links">
            <button onClick={() => onNavigate('/?category=أخبار الجامعة')}>أخبار الجامعة</button>
            <button onClick={() => onNavigate('/?category=تقارير وتحقيقات')}>تقارير وتحقيقات</button>
            <button onClick={() => onNavigate('/?category=الصورة الفوتوغرافية')}>الصورة الفوتوغرافية</button>
            <button onClick={() => onNavigate('/#about')}>من نحن</button>
          </div>
        </div>
        <div>
          <span className="footer-label">لنتواصل</span>
          <div className="footer-contact">
            <p>جامعة ديالى — قسم الإعلام الرقمي</p>
            {email && <p dir="ltr">{email}</p>}
            <p>ديالى، العراق</p>
          </div>
        </div>
        <div className="footer-note">
          <span className="footer-label">مبدأنا التحريري</span>
          <p>نصغي أولًا، نتحقق دائمًا، ونترك للصورة أن تكمل الخبر.</p>
          <button className="footer-back-top" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>العودة إلى الأعلى <ArrowUpLeft size={15} /></button>
        </div>
      </div>
      <div className="footer-bottom container">
        <span>© ٢٠٢٦ الصورة والخبر. محتوى تجريبي للتعريف بالمنصة.</span>
        <span>صُنع بأصوات طلبة الإعلام الرقمي</span>
      </div>
    </footer>
  );
}
