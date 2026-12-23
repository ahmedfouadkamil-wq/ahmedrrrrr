export const formatArabicDate = (value: string) =>
  new Intl.DateTimeFormat('ar-IQ', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(value));

export const formatArabicDateTime = (value: string) =>
  new Intl.DateTimeFormat('ar-IQ', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(value));

export const makeSlug = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[^\u0600-\u06FF\w\s-]/g, '')
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-');

export const formatCompactArabic = (value: number) => {
  if (!Number.isFinite(value) || value < 0) return '٠';
  if (value < 1000) return value.toLocaleString('ar-IQ');
  return new Intl.NumberFormat('ar-IQ', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
};
