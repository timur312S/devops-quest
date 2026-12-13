import { useLocale } from '../i18n';
import { configurationIssue, simpleErrorHint } from './error-explanations';
export function ErrorExplanation({
  day,
  prompt = '',
  reason,
  attempt,
  expected,
  raw,
  onOpen,
}: {
  day: number;
  prompt?: string;
  reason?: string;
  attempt?: string;
  expected?: string;
  raw?: string;
  onOpen?: () => void;
}) {
  const { locale } = useLocale();
  const text = (ru: string, en: string) => (locale === 'ru' ? ru : en);
  const hint = simpleErrorHint(day, prompt, locale);
  const issue = raw === undefined ? 'quiz' : configurationIssue(raw);
  const description =
    issue === 'syntax'
      ? text(
          'Проверка пока не смогла прочитать JSON. Это ошибка записи текста, а не результат проверки системы.',
          'The checker could not read the JSON yet. This is a text-format problem, not a system check result.',
        )
      : issue === 'object'
        ? text(
            'Здесь нужен один JSON-объект: набор полей внутри { }. Список, число или пустое значение не подходят.',
            'This task needs one JSON object: a set of fields inside { }. A list, number or null is not suitable.',
          )
        : issue === 'size'
          ? text(
              'Текст превышает лимит упражнения — 12 000 символов. Проверка ещё не запускалась.',
              'The text exceeds this exercise’s 12,000-character limit. The check has not run yet.',
            )
          : issue === 'conditions'
            ? text(
                'JSON прочитан, но одно или несколько условий упражнения не выполнены. Это не сообщение о состоянии твоего компьютера.',
                'The JSON was read, but one or more exercise conditions were not met. This does not describe the state of your computer.',
              )
            : text(
                'Выбранный вариант не соответствует условию этого вопроса. Разберём, какое различие здесь важно.',
                'The selected answer does not match this question’s conditions. Let’s examine the distinction that matters.',
              );
  const check =
    issue === 'syntax'
      ? text(
          'Проверь кавычки вокруг названий полей, запятые между полями и парные скобки. Исправь одну ошибку и проверь снова.',
          'Check quotes around field names, commas between fields and matching brackets. Fix one issue and check again.',
        )
      : issue === 'object'
        ? text(
            'Начни с исходного объекта упражнения. Меняй только нужные поля, сохраняя остальные наблюдения.',
            'Start with the original exercise object. Change only the required fields while keeping the other observations.',
          )
        : issue === 'size'
          ? text(
              'Оставь только JSON этого упражнения. Не вставляй в редактор логи и весь текст урока.',
              'Keep only this exercise’s JSON. Do not paste logs or the whole lesson into the editor.',
            )
          : hint.check;
  return (
    <details
      className="error-explanation"
      onToggle={(event) => {
        if (event.currentTarget.open) onOpen?.();
      }}
    >
      <summary>{text('Объяснить проще', 'Explain it simply')}</summary>
      <div className="error-explanation-body" lang={locale}>
        <h4>{text('1. Что произошло', '1. What happened')}</h4>
        <p>{description}</p>
        {attempt && (
          <p>
            <strong>{text('Твой вариант: ', 'Your answer: ')}</strong>
            {attempt}
          </p>
        )}
        <h4>{text('2. Главная мысль простыми словами', '2. The main idea in simple words')}</h4>
        <p>
          {['syntax', 'object', 'size'].includes(issue)
            ? text(
                'Сначала проверка должна понять формат данных. Только после этого она сможет сравнить значения с условиями задачи.',
                'First, the checker must understand the data format. Only then can it compare the values with the task conditions.',
              )
            : hint.idea}
        </p>
        <h4>{text('3. Что проверить', '3. What to check')}</h4>
        <p>{check}</p>
        {reason && (
          <details>
            <summary>{text('Пояснение из задания', 'Explanation from the task')}</summary>
            <p>{reason}</p>
          </details>
        )}
        {expected && (
          <details>
            <summary>
              {text('Сравнить с верным вариантом', 'Compare with the correct answer')}
            </summary>
            <p>{expected}</p>
          </details>
        )}
        <h4>{text('4. Попробуй ещё раз', '4. Try again')}</h4>
        <p>
          {text(
            'Скажи своими словами, какое наблюдение нужно получить. Затем измени ответ или одно поле и повтори проверку.',
            'Say in your own words what observation you need. Then change your answer or one field and run the check again.',
          )}
        </p>
        <small>
          {text(
            'Это заранее подготовленный учебный разбор. Приложение не читает Terminal и не оценивает твои способности.',
            'This is prepared learning guidance. The application does not read your terminal or assess your ability.',
          )}
        </small>
      </div>
    </details>
  );
}
