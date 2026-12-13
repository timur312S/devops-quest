import translations from './library.en.json';
import { useLocale } from '../i18n';
const english: Record<string, string> = translations;
export function translateLibraryText(text: string | null | undefined, locale: 'ru' | 'en'): string {
  if (text == null) return '';
  if (locale === 'ru') return text;
  const key = text.replace(/\s+/g, ' ').trim();
  const translated = english[key];
  if (!translated) {
    for (const [source, target] of Object.entries(english)) {
      if (source.length > 50 && text.startsWith(source + ' '))
        return target + ' ' + translateLibraryText(text.slice(source.length + 1), locale);
    }
    return text;
  }
  return (text.startsWith(' ') ? ' ' : '') + translated + (text.endsWith(' ') ? ' ' : '');
}
export function useLibraryCopy() {
  const { locale } = useLocale();
  return { locale, tr: (text: string | null | undefined) => translateLibraryText(text, locale) };
}
