import { useState, lazy, Suspense } from 'react';
const ConfigEditor = lazy(() =>
  import('../learning/ConfigEditor').then((m) => ({ default: m.ConfigEditor })),
);
import scenarios from './scenarios.json';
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
      <span className="atlas-eyebrow">КОНФИГУРАЦИОННЫЙ ТРЕНАЖЁР · ДЕНЬ {day}</span>
      <h3>Измени условие. Проверь следствие.</h3>
      <p>
        Редактируй JSON ниже. Это модель решения без вызовов AWS, Docker, Ansible или Kubernetes.
        Проверка ограничена заданными полями и неизменностью исходных наблюдений.
      </p>
      <Suspense fallback={<p role="status">Открываем редактор…</p>}>
        <ConfigEditor
          label={`Конфигурация ${lessonId(day)}`}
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
          Проверить конфигурацию
        </button>
        <button
          onClick={() => {
            setShowHint((x) => !x);
            onHint();
          }}
        >
          {showHint ? 'Скрыть подсказку' : 'Подсказка по причине'}
        </button>
        <button onClick={() => setReset(true)}>Начать этот случай заново</button>
      </div>
      {reset && (
        <div role="alert">
          <p>Будет заменён только JSON этого дня. Заметки и английский останутся.</p>
          <button
            onClick={() => {
              onDraft(JSON.stringify(scenario.initial, null, 2));
              setChecks([]);
              setError('');
              setReset(false);
            }}
          >
            Подтвердить сброс JSON
          </button>
          <button onClick={() => setReset(false)}>Отмена</button>
        </div>
      )}
      {showHint && <p>{scenario.reason}</p>}
      {error && <p role="alert">Проверка не выполнена: {error}</p>}
      {checks.length > 0 && (
        <div role="status">
          <ul>
            {checks.map((c) => (
              <li key={c.label}>
                {c.pass ? 'PASS' : 'FAIL'} · {c.label}
              </li>
            ))}
          </ul>
          <strong>
            {pass
              ? 'Условия модели выполнены. Теперь объясни решение и его границы.'
              : 'Исправь невыполненные условия и проверь снова.'}
          </strong>
        </div>
      )}
      <p className="atlas-caption">
        Для реальной системы понадобилось бы: {scenario.evidence} Успех модели этим доказательством
        не является.
      </p>
    </section>
  );
}
