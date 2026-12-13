import figures from '../figures.json';
import photographs from './photographs.json';
import type { Locale } from '../i18n';
import { localizeLearningData } from './screen-locale';
export const getFigures = (locale: Locale) => localizeLearningData(locale, figures);
export const getPhotographs = (locale: Locale) => localizeLearningData(locale, photographs);
import scenarios from '../curriculum/scenarios.json';
import models from '../curriculum/models.json';
import englishScenarios from './scenario-copy.en.json';
const copies: Record<string, { reason: string; evidence: string }> = englishScenarios;
export function getScenarioCopy(locale: Locale, day: number) {
  const source = scenarios.find((item) => item.day === day);
  if (!source) return undefined;
  return locale === 'en' ? copies[String(day)] : source;
}
export function getAdditionalModels(locale: Locale) {
  if (locale === 'ru') return models;
  return models.map((model) => {
    const source = scenarios.find((item) => item.day === model.day)!;
    const copy = copies[String(model.day)];
    if (!copy) return model;
    return {
      ...model,
      title: `${source.term}: compare conditions`,
      choices: ['Initial configuration', 'Target condition'],
      results: [
        `${JSON.stringify(source.initial)} — ${copy.reason}`,
        `${JSON.stringify(source.patch)} — ${copy.evidence} This explains a model, not real execution.`,
      ],
    };
  });
}
