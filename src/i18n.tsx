import { createContext, useCallback, useContext, useEffect, useId, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { ru } from './locales/ru';
import type { MessageKey, UiMessages } from './locales/ru';
import { en } from './locales/en';

export type Locale = 'ru' | 'en';
export type { MessageKey, UiMessages } from './locales/ru';
export const LOCALE_KEY = 'devops-practice.locale.v1';
export const uiMessages: Record<Locale, UiMessages> = { ru, en };

type LocaleState = { locale: Locale; preferenceSaved: boolean };
type LocaleContextValue = LocaleState & {
  setLocale: (locale: Locale) => void;
  t: (key: MessageKey, values?: Record<string, string | number>) => string;
  messages: UiMessages;
  /** The selected course language shares the same progress identifiers. */
  contentLocale: Locale;
};
const LocaleContext = createContext<LocaleContextValue | null>(null);

function readPreference(): LocaleState {
  if (typeof window === 'undefined') return { locale: 'ru', preferenceSaved: true };
  try {
    const value = window.localStorage.getItem(LOCALE_KEY);
    return { locale: value === 'en' ? 'en' : 'ru', preferenceSaved: true };
  } catch {
    return { locale: 'ru', preferenceSaved: false };
  }
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<LocaleState>(readPreference);
  const setLocale = useCallback((locale: Locale) => {
    if (locale !== 'ru' && locale !== 'en') return;
    let preferenceSaved = true;
    try {
      window.localStorage.setItem(LOCALE_KEY, locale);
    } catch {
      // Language switching must work even when storage is blocked or full.
      preferenceSaved = false;
    }
    setState({ locale, preferenceSaved });
  }, []);
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === LOCALE_KEY) setState(readPreference());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);
  const messages = uiMessages[state.locale];
  useEffect(() => {
    document.documentElement.lang = state.locale;
    document.title = messages['meta.title'];
    let description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    if (!description) {
      description = document.createElement('meta');
      description.name = 'description';
      document.head.append(description);
    }
    description.content = messages['meta.description'];
  }, [state.locale, messages]);
  const value = useMemo<LocaleContextValue>(
    () => ({
      ...state,
      setLocale,
      messages,
      contentLocale: state.locale,
      t: (key, values) =>
        messages[key].replace(/\{([a-zA-Z0-9_]+)\}/g, (match, name: string) =>
          values && Object.hasOwn(values, name) ? String(values[name]) : match,
        ),
    }),
    [state, setLocale, messages],
  );
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext);
  if (!value) throw new Error('useLocale must be used within LocaleProvider.');
  return value;
}

export function LanguageSwitch({
  className,
  showContentNotice = true,
}: {
  className?: string;
  showContentNotice?: boolean;
}) {
  const { locale, setLocale, t, preferenceSaved } = useLocale();
  const noticeId = useId();
  return (
    <div className={className ?? 'language-switch'}>
      <div
        role="group"
        aria-label={t('language.label')}
        aria-describedby={showContentNotice ? noticeId : undefined}
      >
        {(['ru', 'en'] as const).map((item) => (
          <button
            key={item}
            type="button"
            lang={item}
            aria-label={t(item === 'ru' ? 'language.ru' : 'language.en')}
            aria-pressed={locale === item}
            onClick={() => setLocale(item)}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>
      {showContentNotice && (
        <p id={noticeId} className="language-content-notice">
          {t('language.contentNotice')}
        </p>
      )}
      {!preferenceSaved && <p role="status">{t('language.saveWarning')}</p>}
    </div>
  );
}
