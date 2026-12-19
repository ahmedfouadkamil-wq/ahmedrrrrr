# Project memory

## Product intent & audience

- **الصورة والخبر | THE IMAGE & THE NEWS** — Arabic RTL digital journalism platform for Digital Media students at University of Diyala; independent student voice.
- Three surfaces: editorial homepage, dedicated article pages, authenticated admin dashboard with real persistent DB + image storage.
- Homepage sections: breaking ticker, featured story, latest, university/Iraq/international news, digital media tech, photojournalism, investigations, student opinion, interviews/podcasts, creative works, most-read, newsletter.
- Demo content must be realistic Arabic sample articles, clearly marked as demonstration; never presented as verified real news.

## Brand personality & voice

- Serious, independent, professional journalism; visual-storytelling focused; student pride ("celebrating student pens and talents").
- Professional journalistic writing style, appropriate Arabic headlines; interface fully Arabic with English support where fitting.

## Visual design & UX direction

- Strict brand colors: deep dark teal `#002B2B` (main bg), burnt orange `#C65A32` (accent), white `#FFFFFF` (text/headlines), darker teal shades for cards/secondary backgrounds.
- **Do not modify the uploaded logo**: original orange camera-aperture + fountain-pen mark kept as-is in header/footer; standalone symbol as favicon; no recolor, distortion, or replacement.
- Premium international editorial look; elegant Arabic typography; RTL layout, responsive desktop/tablet/mobile; subtle animations; strong readability and hierarchy.
- Graceful handling of missing article fields: no broken image icons — branded dark-teal placeholder background in cards, featured story, and article page; empty summary lines omitted; missing body shows "سيكتمل نصها قريبًا" notice; empty source box hidden.

## Decisions, constraints & rationale

- Vite + React (JSX, Tailwind, lucide-react, `@/` alias per `.bolt/prompt`); avoid extra UI/icon packages unless necessary.
- Admin fully auth-protected; content persisted via database + image storage, not frontend state.
- Features: working search, category filters, sharing, related articles, pagination/load-more, Arabic date formatting, reading time, sources, SEO-friendly URLs, optimized images.
- Admin capabilities: CRUD articles, photo upload, categories, authors, publish/draft, homepage featuring, breaking-news management.
- **Flexible publishing (implemented)**: only the title (عنوان المقال) is required to publish; content, image, category, summary, tags, author, date, source are all optional to allow quick publishing.
- **Site settings (implemented)**: admin "الإعدادات" section edits contact email, about text, and social links (Instagram, Facebook, X, YouTube, Telegram, TikTok, WhatsApp); persisted in DB; displayed dynamically in footer/header/contact; empty platform hides its icon; server-side URL validation; read is public, save restricted to super admin.
- **Editor management (implemented)**:
  - Direct editor creation in dashboard (email + name + password, min 6 chars) — pre-verified, immediate login via "دخول التحرير"; no invite emails.
  - Permanent editor deletion via `remove-editor` edge function: removes auth record, profile/editor row, display name, and uploaded images; UI refreshes via `loadAdminData()`; deleted editors never reappear.
  - Deleted editors' articles remain published unbylined to preserve archive.
  - Server-side guards: cannot delete self or the super admin; deletion requires super-admin auth.
  - Cloud functions `invite-editor` (direct-create) and `remove-editor` deployed.
- Prior fixes: invalid Arabic-numeric literal in JSX replaced; Vite favicon swapped for brand symbol; unused imports removed; production build passes.

## Open questions & assumptions

- Exact auth mechanism and DB/storage provider not yet specified by user — chosen to satisfy "real persistent" requirement with free-tier services (edge functions + auth + DB in use).
- Deployment target TBD; must remain free-service compatible.
- Sample article author names/categories are placeholder pending real contributor roster.
- Editor roles/permissions granularity beyond admin-vs-editor not yet defined.
- Whether "any other active social platforms" beyond the current set (email, Instagram, Facebook, X, YouTube, Telegram, TikTok, WhatsApp) are needed remains unconfirmed.