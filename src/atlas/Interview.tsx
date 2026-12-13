import { useState, useEffect } from 'react';
import { Speak, Recorder } from '../ui';
import { useLocale } from '../i18n';
import { LearningActivityProvider, useLearningActive } from '../activity';
import { Action, Tag, downloadFile } from './ui';
import type { Shared } from './ui';
import type { AtlasState } from '../atlas-model';
import { restartInterview } from '../atlas-model';
import { newRoleInterviews, roleInterviews } from '../role-interviews';
import { RoleInterviews } from './RoleInterviews';
import {
  interviewStart,
  followups,
  interviewEnd,
  commonAnswerExamples,
  wordCards,
} from './content';

/** All four modes share Atlas persistence; selecting a role never discards a draft. */
export function Interview(props: Shared) {
  const { locale } = useLocale();
  const active = useLearningActive();
  const data = props.state.roleInterviews ?? newRoleInterviews();
  return (
    <>
      <nav
        className="atlas-mode-options"
        aria-label={locale === 'ru' ? 'Выбери собеседника' : 'Choose interviewer'}
      >
        {roleInterviews.map((role) => (
          <button
            type="button"
            key={role.id}
            aria-pressed={data.selected === role.id}
            onClick={() =>
              props.update((s) => ({
                ...s,
                roleInterviews: { ...(s.roleInterviews ?? newRoleInterviews()), selected: role.id },
              }))
            }
          >
            {role.title[locale]}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={data.selected === 'network'}
          onClick={() =>
            props.update((s) => ({
              ...s,
              roleInterviews: { ...(s.roleInterviews ?? newRoleInterviews()), selected: 'network' },
            }))
          }
        >
          {locale === 'ru' ? 'Сетевой мини-кейс · 3 вопроса' : 'Network mini-case · 3 questions'}
        </button>
      </nav>
      {data.selected !== 'network' && (
        <LearningActivityProvider active={active}>
          <RoleInterviews {...props} />
        </LearningActivityProvider>
      )}
      <div hidden={data.selected !== 'network'}>
        <LearningActivityProvider active={active && data.selected === 'network'}>
          <NetworkInterview {...props} />
        </LearningActivityProvider>
      </div>
    </>
  );
}
function NetworkInterview({ state, update, navigate }: Shared) {
  const { locale } = useLocale();
  const tr = (ru: string, en: string) => (locale === 'ru' ? ru : en);
  const active = useLearningActive();
  const interview = state.interview;
  const [translation, setTranslation] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [started, setStarted] = useState(
    interview.complete || interview.answers.some((x) => x.trim()),
  );
  const [recorded, setRecorded] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!active || !started || interview.complete) return;
    const timer = setInterval(() => setElapsed((x) => x + 1), 1000);
    return () => clearInterval(timer);
  }, [active, started, interview.complete]);
  const prompts = [interviewStart, followups[interview.approach], interviewEnd];
  const examples = [
    commonAnswerExamples[0],
    {
      ports: commonAnswerExamples[1],
      restart:
        'Before restarting again, I would compare the port mapping with the application logs and inspect the listening socket. I would use that evidence to choose one change, then test it.',
      network:
        'I would follow the request from host port 8080 to the published container port, then check the port and address the process listens on. Localhost inside the container is a different network context.',
    }[interview.approach],
    commonAnswerExamples[2],
  ];
  const translations = [
    'Сначала я бы уточнил URL и воспроизвёл проблему. Затем сравнил бы опубликованный порт с портом в журнале приложения. Запущенный контейнер ещё не доказывает сетевую доступность приложения.',
    {
      ports:
        'В этом учебном случае я бы направил порт хоста 8080 на порт контейнера 5000. Ещё проверил бы адрес, который слушает процесс. Я бы изменил одну настройку и повторил проверку.',
      restart:
        'Перед повторным перезапуском я бы сравнил сопоставление портов с журналом приложения и проверил слушающий сокет. По этим данным выбрал бы одно изменение и проверил его.',
      network:
        'Я бы проследил запрос от порта хоста 8080 к опубликованному порту контейнера, затем проверил порт и адрес процесса. Localhost внутри контейнера относится к другой сетевой среде.',
    }[interview.approach],
    'Я бы повторил тот же HTTP-запрос и проверил код статуса и тело ответа. Разработчику объяснил бы причину, своё изменение и то, что подтвердила проверка.',
  ];
  function edit(fn: (i: AtlasState['interview']) => AtlasState['interview']) {
    update((s) => ({ ...s, interview: fn(s.interview) }));
  }
  function next() {
    edit((i) => ({
      ...i,
      answers: i.answers.map((a, n) =>
        n === i.index && !a.trim() && recorded
          ? tr(
              '[Ответ записан вслух; аудио хранится только в открытой вкладке]',
              '[Spoken answer recorded; audio exists only in this open tab]',
            )
          : a,
      ),
      index: Math.min(2, i.index + 1),
      complete: i.index === 2,
    }));
    setTranslation(false);
    setShowExample(false);
    setRecorded(false);
  }
  function restart() {
    edit((i) => restartInterview(i, new Date().toISOString()));
    setStarted(false);
    setElapsed(0);
    setShowExample(false);
    setRecorded(false);
  }
  function exportInterview() {
    downloadFile(
      'devops-quest-interview.txt',
      prompts
        .map(
          (p, n) =>
            `${n + 1}. ${p[0]}\n${p[1]}\n\n${tr('Мой ответ', 'My answer')}:\n${interview.answers[n] || '—'}\n\n${tr('Ориентир', 'Example')}:\n${examples[n]}\n${translations[n]}`,
        )
        .join('\n\n---\n\n'),
    );
  }
  const rubric = [
    tr(
      'Названа наблюдаемая проблема и первый шаг проверки.',
      'Names the observed problem and the first diagnostic step.',
    ),
    tr(
      'Причина связана с журналом, конфигурацией или сокетом.',
      'Links the cause to logs, configuration or a listening socket.',
    ),
    tr('Исправление подтверждено повторным запросом.', 'Verifies the fix with a repeated request.'),
    tr(
      'Понятно сказано, что сделано в учебном проекте.',
      'Clearly states the limits of the training project.',
    ),
  ];
  const review = (answers: string[], approach: AtlasState['interview']['approach']) =>
    [interviewStart, followups[approach], interviewEnd].map((p, n) => (
      <details className="atlas-answer-review" key={n} open={n === 0}>
        <summary>
          {n + 1}. {p[0]}
        </summary>
        <p lang="en">{p[0]}</p>
        <details>
          <summary>{tr('Перевод вопроса', 'Russian question translation')}</summary>
          <p lang="ru">{p[1]}</p>
        </details>
        <strong>{tr('Твой ответ', 'Your answer')}</strong>
        <p className="atlas-own-answer">
          {answers[n] || tr('Ответ не сохранён.', 'No answer saved.')}
        </p>
      </details>
    ));
  return (
    <>
      <div className="atlas-page-heading">
        <div>
          <span className="atlas-eyebrow">
            {tr('СФОРМУЛИРУЙ СВОЮ МЫСЛЬ', 'EXPLAIN YOUR THINKING')}
          </span>
          <h2>{tr('Теперь объясни это инженеру.', 'Now explain it to an engineer.')}</h2>
          <p>
            {tr(
              'Три вопроса. Свой ответ. Понятные критерии разбора.',
              'Three questions. Your own answer. Explicit review criteria.',
            )}
          </p>
        </div>
        <Tag tone="lilac">Technical English · B1–B2</Tag>
      </div>
      <div className="atlas-interview-layout">
        <aside className="atlas-interviewer">
          <div className="atlas-interviewer-art" aria-hidden="true">
            <div className="atlas-portrait-ring" />
            <div className="atlas-portrait-head" />
            <div className="atlas-portrait-body" />
            <span className="atlas-portrait-spark">✳</span>
          </div>
          <span className="atlas-eyebrow">{tr('РОЛЬ СОБЕСЕДНИКА', 'INTERVIEWER ROLE')}</span>
          <h3>DevOps engineer</h3>
          <p>
            {tr(
              'Хочу понять, как ты строишь гипотезу и чем подтверждаешь результат.',
              'I want to understand how you form a hypothesis and verify the result.',
            )}
          </p>
          <div className="atlas-interview-context">
            <strong>{tr('Контекст', 'Context')}</strong>
            <p>
              {tr(
                'Учебный локальный сервис. Здесь нет DNS, TLS и облачного балансировщика. Рассказывай о своём учебном опыте.',
                'A local training service. No DNS, TLS or cloud load balancer. Describe your own training experience.',
              )}
            </p>
          </div>
          <div className="atlas-interview-timer">
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}{' '}
            <span>{tr('в текущей сессии', 'in this session')}</span>
          </div>
        </aside>
        <section className="atlas-interview-card">
          {!started ? (
            <>
              <Tag tone="lilac">{tr('Выбери режим', 'Choose a mode')}</Tag>
              <h3>{tr('Расскажи, как ты нашёл причину.', 'Explain how you found the cause.')}</h3>
              <p>
                {tr(
                  'Ответь своими словами, затем сравни ход мысли с критериями и образцами. Автоматической AI-оценки нет.',
                  'Answer in your own words, then compare your reasoning with criteria and examples. There is no automatic AI scoring.',
                )}
              </p>
              <div className="atlas-mode-options">
                {(['practice', 'mock'] as const).map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={interview.mode === mode}
                    onClick={() => edit((i) => ({ ...i, mode }))}
                  >
                    <strong>
                      {mode === 'practice'
                        ? tr('Тренировка', 'Practice')
                        : tr('Собеседование', 'Mock interview')}
                    </strong>
                    <span>
                      {mode === 'practice'
                        ? tr(
                            'Перевод, ориентир и повторная попытка.',
                            'Translation, example and retry.',
                          )
                        : tr(
                            'Без образцов во время ответа. Разбор в конце.',
                            'No samples during answers. Review at the end.',
                          )}
                    </span>
                  </button>
                ))}
              </div>
              <Action onClick={() => setStarted(true)} icon="mic">
                {tr('Начать разговор', 'Start conversation')}
              </Action>
            </>
          ) : interview.complete ? (
            <>
              <Tag tone="green">{tr('Попытка сохранена', 'Attempt saved')}</Tag>
              <h3>{tr('Посмотри на свой ход мысли.', 'Review your reasoning.')}</h3>
              <p>
                {tr(
                  'Разбор по критериям без автоматического балла. Выбери одну вещь для улучшения. Это не подтверждение квалификации.',
                  'Review against criteria without an automatic score. Choose one improvement. This does not establish qualification.',
                )}
              </p>
              {interview.usedExample && (
                <p>
                  {tr(
                    'Во время тренировки был открыт образец.',
                    'A sample was opened during practice.',
                  )}
                </p>
              )}
              <div className="atlas-rubric">
                <strong>
                  {tr('Четыре опоры сильного ответа', 'Four elements of a strong answer')}
                </strong>
                <ul>
                  {rubric.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
              {review(interview.answers, interview.approach)}
              {examples.map((example, n) => (
                <details className="atlas-answer-review" key={n}>
                  <summary>
                    {tr('Возможная формулировка', 'Possible wording')} · {n + 1}
                  </summary>
                  <p lang="en">{example}</p>
                  <details>
                    <summary>{tr('Перевод образца', 'Russian sample translation')}</summary>
                    <p lang="ru">{translations[n]}</p>
                  </details>
                  <p>
                    {tr(
                      'Другой корректный подход допустим. Название команды само по себе не доказывает понимание.',
                      'Other correct approaches are valid. Naming a command alone does not demonstrate understanding.',
                    )}
                  </p>
                </details>
              ))}
              <div className="atlas-interview-end-actions">
                <Action onClick={exportInterview} icon="download">
                  {tr('Скачать разбор', 'Download review')}
                </Action>
                <Action onClick={restart} secondary icon="repeat">
                  {tr('Попробовать ещё раз', 'Try again')}
                </Action>
              </div>
              <button type="button" className="atlas-inline-link" onClick={() => navigate('lab')}>
                {tr('Вернуться в лабораторию ↗', 'Return to lab ↗')}
              </button>
            </>
          ) : (
            <>
              <div className="atlas-question-meta">
                <Tag tone="lilac">
                  {interview.mode === 'practice'
                    ? tr('Тренировка', 'Practice')
                    : tr('Собеседование', 'Mock interview')}
                </Tag>
                <span>
                  {tr('ВОПРОС', 'QUESTION')} {interview.index + 1} / 3
                </span>
              </div>
              <h3 className="atlas-interview-question" lang="en">
                {prompts[interview.index][0]}
              </h3>
              <div className="atlas-question-tools">
                <Speak text={prompts[interview.index][0]} />
                {interview.mode === 'practice' && (
                  <button
                    type="button"
                    className="atlas-inline-link"
                    aria-expanded={translation}
                    onClick={() => setTranslation((x) => !x)}
                  >
                    {translation
                      ? tr('Скрыть перевод', 'Hide Russian translation')
                      : tr('Перевод вопроса', 'Russian question translation')}
                  </button>
                )}
              </div>
              {translation && (
                <p className="atlas-translation" lang="ru">
                  {prompts[interview.index][1]}
                </p>
              )}
              {interview.index === 0 && (
                <fieldset className="atlas-approach">
                  <legend>
                    {tr('Какой подход ты развернёшь в ответе?', 'Which approach will you explain?')}
                  </legend>
                  {[
                    ['ports', tr('Сравнить порты и журнал', 'Compare ports and logs')],
                    ['restart', tr('Начать с перезапуска', 'Start with a restart')],
                    ['network', tr('Проверить путь соединения', 'Check the connection path')],
                  ].map(([id, title]) => (
                    <label key={id}>
                      <input
                        type="radio"
                        name="network-approach"
                        checked={interview.approach === id}
                        onChange={() =>
                          edit((i) => ({
                            ...i,
                            approach: id as AtlasState['interview']['approach'],
                          }))
                        }
                      />
                      {title}
                    </label>
                  ))}
                  <small>
                    {tr(
                      'Выбор меняет следующее уточнение, а не оценивает правильность.',
                      'Your choice changes the follow-up; it does not score correctness.',
                    )}
                  </small>
                </fieldset>
              )}
              <label className="atlas-answer-label" htmlFor="atlas-answer">
                {tr('Твой ответ', 'Your answer')}{' '}
                <span>{tr('Текстом или вслух', 'Written or spoken')}</span>
              </label>
              <textarea
                id="atlas-answer"
                rows={6}
                maxLength={4000}
                placeholder="I would first check…"
                value={interview.answers[interview.index]}
                onChange={(e) =>
                  edit((i) => ({
                    ...i,
                    answers: i.answers.map((a, n) => (n === i.index ? e.target.value : a)),
                  }))
                }
              />
              <div className="atlas-interview-recorder">
                <Recorder
                  key={interview.index}
                  answerLimit={4000}
                  onRecorded={() => setRecorded(true)}
                  onTranscript={(text) =>
                    edit((i) => ({
                      ...i,
                      answers: i.answers.map((a, n) => (n === i.index ? text.slice(0, 4000) : a)),
                    }))
                  }
                />
              </div>
              {interview.mode === 'practice' && (
                <>
                  <button
                    type="button"
                    className="atlas-hint-button"
                    disabled={!interview.answers[interview.index].trim() && !recorded}
                    onClick={() => {
                      setShowExample((x) => !x);
                      edit((i) => ({ ...i, usedExample: true }));
                    }}
                  >
                    {showExample
                      ? tr('Скрыть ориентир', 'Hide example')
                      : tr('Помоги построить ответ', 'Help structure the answer')}
                  </button>
                  {showExample && (
                    <div className="atlas-hint">
                      <strong>
                        {tr('Наблюдение → проверка → вывод', 'Observation → check → conclusion')}
                      </strong>
                      <p lang="en">{examples[interview.index]}</p>
                      <details>
                        <summary>{tr('Перевод образца', 'Russian sample translation')}</summary>
                        <p lang="ru">{translations[interview.index]}</p>
                      </details>
                      <p>
                        {tr(
                          'Следующую попытку сформулируй своими словами.',
                          'Use your own words on the next attempt.',
                        )}
                      </p>
                    </div>
                  )}
                </>
              )}
              <div className="atlas-interview-next">
                <span>{tr('Черновик сохраняется локально', 'Draft saved locally')}</span>
                <Action
                  disabled={!interview.answers[interview.index].trim() && !recorded}
                  onClick={next}
                  icon={interview.index === 2 ? 'check' : 'play'}
                >
                  {interview.index === 2
                    ? tr('Перейти к разбору', 'Review answers')
                    : tr('Следующий вопрос', 'Next question')}
                </Action>
              </div>
            </>
          )}
        </section>
      </div>
      {!!interview.history?.length && (
        <section className="atlas-attempt-history">
          <div className="atlas-section-header">
            <h3>{tr('Предыдущие попытки', 'Previous attempts')}</h3>
            <span>{tr('ПОСЛЕДНИЕ ПЯТЬ СОХРАНЕНЫ', 'LAST FIVE SAVED')}</span>
          </div>
          {[...interview.history].reverse().map((attempt, n) => (
            <details className="atlas-answer-review" key={`${attempt.finishedAt}-${n}`}>
              <summary>
                {attempt.mode === 'mock'
                  ? tr('Собеседование', 'Mock interview')
                  : tr('Тренировка', 'Practice')}{' '}
                ·{' '}
                {new Date(attempt.finishedAt).toLocaleDateString(
                  locale === 'ru' ? 'ru-RU' : 'en-GB',
                )}{' '}
                ·{' '}
                {attempt.usedExample
                  ? tr('с образцом', 'with example')
                  : tr('без образца', 'without example')}
              </summary>
              {review(attempt.answers, attempt.approach)}
            </details>
          ))}
        </section>
      )}
      <section className="atlas-word-section">
        <div className="atlas-section-header">
          <h3>{tr('Слова, которые пригодятся', 'Useful words')}</h3>
          <span>{tr('ПРОИЗНЕСИ В СВОЁМ ПРЕДЛОЖЕНИИ', 'USE IN YOUR OWN SENTENCE')}</span>
        </div>
        <div className="atlas-word-grid">
          {wordCards.map(([word, meaning, example]) => (
            <article key={word}>
              <div>
                <h4 lang="en">{word}</h4>
                <Speak text={word} label={tr('Звук', 'Listen')} />
              </div>
              <details>
                <summary>{tr('Перевод на русский', 'Russian meaning')}</summary>
                <span lang="ru">{meaning}</span>
              </details>
              <p lang="en">{example}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
