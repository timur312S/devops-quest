import { ErrorExplanation } from '../learning/ErrorExplanation';
import { useLearningText } from '../learning/screen-locale';
import { useState, lazy, Suspense } from 'react';
const ConfigEditor = lazy(() =>
  import('../learning/ConfigEditor').then((m) => ({ default: m.ConfigEditor })),
);
import scenarios from './scenarios.json';
import { getScenarioCopy } from '../learning/content-locale';
import { useLocale } from '../i18n';
import { localizeModelText } from '../learning/screen-locale';
import { checkScenario } from './case-core';
import type { CaseCheck, Scenario } from './case-core';
import { lessonId } from '../week/model';
export function CaseLab({
  day,
  draft,
  onDraft,
  onHint,
}: {
  day: number;
  draft?: string;
  onDraft: (raw: string) => void;
  onHint: () => void;
}) {
  const tr = useLearningText();
  const { locale } = useLocale();
  const copy = getScenarioCopy(locale, day);
  const scenario = scenarios.find((s) => s.day === day) as Scenario | undefined;
  const [checks, setChecks] = useState<CaseCheck[]>([]),
    [error, setError] = useState(''),
    [showHint, setShowHint] = useState(false),
    [reset, setReset] = useState(false);
  if (!scenario) return null;
  const raw = draft ?? JSON.stringify(scenario.initial, null, 2);
  const pass = checks.length > 0 && checks.every((c) => c.pass);
  return (
    <section className="week-model case-lab">
      <span className="atlas-eyebrow">
        {tr('КОНФИГУРАЦИОННЫЙ ТРЕНАЖЁР · ДЕНЬ') + ' '}
        {day}
      </span>
      <h3>{tr('Измени условие. Проверь следствие.')}</h3>
      <p>
        {tr(
          'Редактируй JSON ниже. Это модель решения без вызовов AWS, Docker, Ansible или Kubernetes. Проверка ограничена заданными полями и неизменностью исходных наблюдений.',
        )}
      </p>
      <Suspense fallback={<p role="status">{tr('Открываем редактор…')}</p>}>
        <ConfigEditor
          label={tr('Конфигурация {0}', lessonId(day))}
          value={raw}
          onChange={(value) => {
            onDraft(value);
            setChecks([]);
            setError('');
          }}
        />
      </Suspense>
      <div className="week-switch">
        <button
          onClick={() => {
            try {
              const result = checkScenario(scenario, raw);
              setChecks(result);
              setError('');
              if (result.some((c) => !c.pass)) onHint();
            } catch (e) {
              setError((e as Error).message);
              setChecks([]);
            }
          }}
        >
          {tr('Проверить конфигурацию')}
        </button>
        <button
          onClick={() => {
            setShowHint((x) => !x);
            onHint();
          }}
        >
          {showHint ? tr('Скрыть подсказку') : tr('Подсказка по причине')}
        </button>
        <button onClick={() => setReset(true)}>{tr('Начать этот случай заново')}</button>
      </div>
      {reset && (
        <div role="alert">
          <p>{tr('Будет заменён только JSON этого дня. Заметки и английский останутся.')}</p>
          <button
            onClick={() => {
              onDraft(JSON.stringify(scenario.initial, null, 2));
              setChecks([]);
              setError('');
              setReset(false);
            }}
          >
            {tr('Подтвердить сброс JSON')}
          </button>
          <button onClick={() => setReset(false)}>{tr('Отмена')}</button>
        </div>
      )}
      {showHint && <p>{copy?.reason ?? scenario.reason}</p>}
      {error && (
        <p role="alert">
          {tr('Проверка не выполнена:') + ' '}
          {localizeModelText(locale, error)}
        </p>
      )}
      {checks.length > 0 && (
        <div role="status">
          <ul>
            {checks.map((c) => (
              <li key={localizeModelText(locale, c.label)}>
                {c.pass ? 'PASS' : 'FAIL'} · {localizeModelText(locale, c.label)}
              </li>
            ))}
          </ul>
          <strong>
            {pass
              ? tr('Условия модели выполнены. Теперь объясни решение и его границы.')
              : tr('Исправь невыполненные условия и проверь снова.')}
          </strong>
        </div>
      )}
      {(error || (checks.length > 0 && !pass)) && (
        <ErrorExplanation
          key={raw}
          day={day}
          prompt={scenario.term}
          raw={raw}
          reason={copy?.reason ?? scenario.reason}
          onOpen={onHint}
        />
      )}
      <p className="atlas-caption">
        {tr('Для реальной системы понадобилось бы:') + ' '}
        {copy?.evidence ?? scenario.evidence}
        {' ' + tr('Успех модели этим доказательством не является.')}
      </p>
    </section>
  );
}
