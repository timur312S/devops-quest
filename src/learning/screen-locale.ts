import { useCallback } from 'react';
import { useLocale } from '../i18n';
import type { Locale } from '../i18n';
import english from './screen-text.en.json';
const translations: Record<string, string> = english;
const russian = Object.fromEntries(Object.entries(translations).map(([ru, en]) => [en, ru]));
const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const formats = Object.entries(translations)
  .filter(([key]) => /\{\d+\}/.test(key))
  .map(([ru, en]) => {
    const pattern = (text: string) =>
      new RegExp(
        '^' +
          text
            .split(/(\{\d+\})/)
            .map((part) => (/^\{\d+\}$/.test(part) ? '(.*?)' : escapePattern(part)))
            .join('') +
          '$',
        's',
      );
    return { ru, en, ruPattern: pattern(ru), enPattern: pattern(en) };
  });
/** Explicit copy lookup: source and translated copy never modify DOM or stored answers. */
export function learningText(locale: Locale, source: string, ...values: unknown[]): string {
  let key = russian[source] ?? source;
  if (!values.length && !Object.hasOwn(translations, key)) {
    for (const format of formats) {
      const match = source.match(format.ruPattern) ?? source.match(format.enPattern);
      if (match) {
        key = format.ru;
        values = match.slice(1);
        break;
      }
    }
  }
  const text = locale === 'en' ? (translations[key] ?? source) : key;
  return text.replace(/\{(\d+)\}/g, (match, index: string) =>
    Number(index) < values.length
      ? typeof values[Number(index)] === 'string'
        ? learningText(locale, values[Number(index)] as string)
        : String(values[Number(index)])
      : match,
  );
}
export function useLearningText() {
  const { locale } = useLocale();
  return useCallback(
    (source: string, ...values: unknown[]) => learningText(locale, source, ...values),
    [locale],
  );
}
export function localizeLearningData<T>(locale: Locale, value: T): T {
  if (typeof value === 'string') return learningText(locale, value) as T;
  if (Array.isArray(value)) return value.map((item) => localizeLearningData(locale, item)) as T;
  if (value && typeof value === 'object')
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, localizeLearningData(locale, item)]),
    ) as T;
  return value;
}
/** The model stores original diagnostic text. Translate only its displayed explanation. */
export function localizeModelText(locale: Locale, source: string): string {
  if (locale === 'ru') return source;
  const direct = learningText(locale, source);
  if (direct !== source) return direct;
  return source
    .replace(
      /Docker направляет запрос на (\d+), но процесс слушает (\d+)\./g,
      'Docker forwards the request to $1, but the process listens on $2.',
    )
    .replace(
      /Модель: на порту (\d+) нет опубликованного сервиса\./g,
      'Model: no service is published on port $1.',
    )
    .replace(
      /Модель: на порту контейнера (\d+) нет слушающего процесса\./g,
      'Model: no process is listening on container port $1.',
    )
    .replace(
      'Running показывает состояние контейнера, а не доступность сайта.',
      'Running describes the container state, not website reachability.',
    )
    .replace('# Контекст: ВНУТРИ учебного контейнера', '# Context: INSIDE the training container')
    .replace('(нет слушающего процесса)', '(no listening process)')
    .replace(/^Условие: /, 'Condition: ');
}
