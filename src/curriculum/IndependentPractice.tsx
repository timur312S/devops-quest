import { useLocale } from '../i18n';
import extensions from './depth-extensions.json';

/** Local evidence stays in the terminal; this component never awards course credit. */
export function IndependentPractice({ day }: { day: number }) {
  const { locale } = useLocale();
  const language = locale === 'en' ? 'en' : 'ru';
  const focus = extensions.days.find((entry) => entry.day === day);
  const phase = extensions.phases.find((entry) => entry.id === focus?.phase);
  if (!focus || !phase) return null;
  const text = (ru: string, en: string) => (language === 'en' ? en : ru);
  return (
    <section className="week-model independent-practice" aria-labelledby={`independent-${day}`}>
      <span className="atlas-eyebrow">
        {text('САМОСТОЯТЕЛЬНАЯ ПРАКТИКА', 'INDEPENDENT PRACTICE')} · {phase.startDay}–{phase.endDay}
      </span>
      <h3 id={`independent-${day}`}>{phase.title[language]}</h3>
      <p>{focus.focus[language]}</p>
      <p>
        {text(
          'Сегодня внеси этот вклад в общий milestone. К дню ',
          'Add today’s contribution to the shared milestone. By day ',
        )}
        {focus.milestoneDay}
        {text(
          ' заверши артефакты и пройди новый вариант.',
          ', complete the artifacts and attempt a fresh variant.',
        )}
      </p>
      <details>
        <summary>{text('Задание и запуск в терминале', 'Task and terminal setup')}</summary>
        <p>{phase.prerequisites[language]}</p>
        <p>{phase.mission[language]}</p>
        <p>{text('Из корня репозитория выполни:', 'Run from the repository root:')}</p>
        <pre>
          <code>{`python3 practice/independent/lab.py prepare ${phase.id}`}</code>
        </pre>
        <p>
          {text(
            'Команда напечатает новый абсолютный путь. Замени WORKSPACE ниже этим путём в кавычках. Работай только внутри него; исходный input.json не меняй.',
            'The command prints a new absolute path. Replace WORKSPACE below with that quoted path. Work only inside it; leave input.json unchanged.',
          )}
        </p>
        <pre>
          <code>
            {
              'python3 practice/independent/lab.py check "WORKSPACE"\npython3 practice/independent/lab.py reset "WORKSPACE"'
            }
          </code>
        </pre>
        <p>
          {text(
            'check: 0 — все условия прошли, 1 — есть отказ, 2 — ошибка среды/артефакта. reset удалит только этот созданный workspace вместе с работой и напечатает новый путь с новым seed. Перед reset сохрани нужные evidence вне workspace.',
            'check: 0 means all conditions passed, 1 means a failed check, 2 means an environment/artifact error. reset deletes only that created workspace including your work and prints a new path with a fresh seed. Preserve evidence outside the workspace before resetting.',
          )}
        </p>
        <p>
          <strong>{text('Артефакты: ', 'Artifacts: ')}</strong>
          {phase.artifacts[language]}
        </p>
        <p>{phase.checkScope[language]}</p>
        <p>
          {text('Новое условие: ', 'Transfer condition: ')}
          {phase.transfer[language]}
        </p>
        <p>
          {text(
            'Инструкция: practice/independent/README.md. Разбор после попытки: practice/independent/ANSWERS.md. Checker сохраняет check-result.json; браузер не запускает команды и не присваивает зачёт.',
            'Instructions: practice/independent/README.md. Debrief after your attempt: practice/independent/ANSWERS.md. The checker saves check-result.json; the browser does not run commands or award credit.',
          )}
        </p>
      </details>
      <details>
        <summary>
          {text(
            'Самопроверка объяснения — отдельно от checker',
            'Explanation self-rubric — separate from the checker',
          )}
        </summary>
        <p>
          {text(
            'Для каждого пункта: 0 — не могу объяснить; 1 — с подсказкой; 2 — самостоятельно с evidence. Это прозрачная самопроверка, не автоматическая оценка компетенции. Английскую форму оцени отдельно от технической мысли.',
            'Score each item: 0 cannot explain; 1 with a hint; 2 independently with evidence. This is a transparent self-rubric, not an automated competence assessment. Assess English wording separately from technical reasoning.',
          )}
        </p>
        <ul>
          <li>
            {text(
              'Причина: гипотеза, наблюдение и что её опровергнет.',
              'Cause: hypothesis, observation and what would disprove it.',
            )}
          </li>
          <li>
            {text(
              'Проверка: покажи артефакт и независимое условие результата.',
              'Verification: show an artifact and an independent result condition.',
            )}
          </li>
          <li>
            {text(
              'Перенос: новый seed без готового ответа; объясни изменение решения.',
              'Transfer: use a fresh seed without a prepared answer; explain how the decision changes.',
            )}
          </li>
          <li>
            {text(
              'Границы: runtime, fixture, непроверенные предположения и безопасный recovery.',
              'Limits: runtime, fixture, unverified assumptions and safe recovery.',
            )}
          </li>
        </ul>
        <p lang="en">
          In my local training exercise, I changed… I verified… When the condition changed… I have
          not verified…
        </p>
      </details>
    </section>
  );
}
