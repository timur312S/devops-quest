import { useState } from 'react';
import { useLocale } from '../i18n';
import { Speak, Recorder } from '../ui';
import {
  newRoleInterviews,
  roleInterviews,
  transitionRoleSession,
  restartRoleInterview,
  ROLE_ANSWER_LIMIT,
  ROLE_FOLLOWUP_LIMIT,
  ROLE_NOTE_LIMIT,
} from '../role-interviews';
import type { RoleAction, RoleId, RoleResponse, SelfRating } from '../role-interviews';
import { Action, Tag, downloadFile } from './ui';
import type { Shared } from './ui';

export function RoleInterviews({ state, update }: Shared) {
  const { locale } = useLocale();
  const tr = (ru: string, en: string) => (locale === 'ru' ? ru : en);
  const data = state.roleInterviews ?? newRoleInterviews();
  const roleId: RoleId = data.selected === 'network' ? 'devops' : data.selected;
  const role = roleInterviews.find((r) => r.id === roleId)!;
  const session = data.sessions[roleId];
  const response = session.responses[session.index];
  const question = role.questions[session.index];
  const [translations, setTranslations] = useState<Record<string, boolean>>({});
  const translated = (key: string) => !!translations[key];
  const translationButton = (key: string) => (
    <button
      type="button"
      className="atlas-inline-link"
      aria-expanded={translated(key)}
      onClick={() => setTranslations((s) => ({ ...s, [key]: !s[key] }))}
    >
      {translated(key)
        ? tr('Скрыть перевод', 'Hide Russian translation')
        : tr('Перевод на русский', 'Russian translation')}
    </button>
  );
  function dispatch(action: RoleAction) {
    update((s) => {
      const current = s.roleInterviews ?? newRoleInterviews();
      return {
        ...s,
        roleInterviews: {
          ...current,
          sessions: {
            ...current.sessions,
            [roleId]: transitionRoleSession(current.sessions[roleId], action),
          },
        },
      };
    });
  }
  const next = () => dispatch({ type: 'next', now: new Date().toISOString() });
  function restart() {
    update((s) => ({
      ...s,
      roleInterviews: restartRoleInterview(s.roleInterviews ?? newRoleInterviews(), roleId),
    }));
  }
  const ratingLabel = (kind: 'technical' | 'english', score: number) => {
    if (score === -1) return tr('Не оценено', 'Not rated');
    const labels =
      kind === 'technical'
        ? [
            tr('0 · Нужно проверить механизм', '0 · Need to verify the mechanism'),
            tr('1 · Объяснил частично', '1 · Partly explained'),
            tr(
              '2 · Связал факты, действие и проверку',
              '2 · Connected evidence, action and verification',
            ),
          ]
        : [
            tr('0 · Пока трудно передать мысль', '0 · Hard to convey the idea'),
            tr('1 · Понятно с паузами / правками', '1 · Understandable with pauses / corrections'),
            tr('2 · Ясные простые фразы', '2 · Clear, simple sentences'),
          ];
    return labels[score];
  };
  function ratings(r: RoleResponse) {
    return (['technical', 'english'] as const).map((kind) => (
      <fieldset className="atlas-rubric" key={kind}>
        <legend>
          {kind === 'technical'
            ? tr('Техническая самооценка', 'Technical self-assessment')
            : tr('Отдельная самооценка английского', 'Separate English self-assessment')}
        </legend>
        {([0, 1, 2] as const).map((score) => (
          <label key={score} style={{ display: 'block', marginBlock: 8 }}>
            <input
              type="radio"
              name={`${roleId}-${session.index}-${kind}`}
              checked={r[kind] === score}
              onChange={() => dispatch({ type: 'rate', kind, rating: score as SelfRating })}
            />{' '}
            {ratingLabel(kind, score)}
          </label>
        ))}
        {kind === 'english' && (
          <p>
            {tr(
              'Проверь ясность, простые связки и would для плана / прошедшее время только для выполненных действий. Акцент не оценивается.',
              'Check clarity, simple links, and would for plans / past tense only for completed actions. Accent is not assessed.',
            )}
          </p>
        )}
        <label>
          {kind === 'technical'
            ? tr('Одна техническая правка', 'One technical improvement')
            : tr('Одна языковая правка', 'One language improvement')}
          <textarea
            rows={2}
            maxLength={ROLE_NOTE_LIMIT}
            value={r[`${kind}Note`]}
            onChange={(e) => dispatch({ type: 'note', kind: `${kind}Note`, text: e.target.value })}
          />
        </label>
      </fieldset>
    ));
  }
  function review(r: RoleResponse, n: number, archived = false) {
    const q = role.questions[n];
    return (
      <details className="atlas-answer-review" key={q.id} open={!archived && n === 0}>
        <summary>
          {n + 1}. {q.question[locale]}
        </summary>
        <p lang="en">
          <strong>{q.question.en}</strong>
        </p>
        <p className="atlas-own-answer">{r.answer}</p>
        <p lang="en">
          <strong>{q.followup.en}</strong>
        </p>
        <p className="atlas-own-answer">{r.followup}</p>
        <p>
          <strong>{tr('Критерий', 'Criterion')}: </strong>
          {q.criterion[locale]}
        </p>
        <p>
          {tr('Самооценка техники', 'Technical self-rating')}:{' '}
          {ratingLabel('technical', r.technical)}
        </p>
        <p>
          {tr('Самооценка английского', 'English self-rating')}: {ratingLabel('english', r.english)}
        </p>
        <p>
          {tr('Техническая правка', 'Technical improvement')}: {r.technicalNote || '—'}
        </p>
        <p>
          {tr('Языковая правка', 'Language improvement')}: {r.englishNote || '—'}
        </p>
        <p>
          {r.revealed
            ? tr('Образец открыт во время тренировки.', 'Sample opened during practice.')
            : tr('Ответ до образца.', 'Answered before the sample.')}
        </p>
        <p>
          <strong>{tr('Возможная формулировка', 'Possible wording')}</strong>
        </p>
        <p lang="en">{q.sample.en}</p>
        <details>
          <summary>
            {tr(
              'Перевод вопроса, уточнения и образца',
              'Russian translations of question, follow-up and sample',
            )}
          </summary>
          <p lang="ru">{q.question.ru}</p>
          <p lang="ru">{q.followup.ru}</p>
          <p lang="ru">{q.sample.ru}</p>
        </details>
      </details>
    );
  }
  function exportReview() {
    downloadFile(
      `devops-practice-${roleId}-interview.txt`,
      [
        role.title[locale],
        tr(
          'Самооценка, не независимая проверка навыка.',
          'Self-assessment, not independent skill verification.',
        ),
        ...session.responses.map((r, n) => {
          const q = role.questions[n];
          return `${n + 1}. ${q.question.en}\n${q.question.ru}\n\n${r.answer}\n\n${q.followup.en}\n${q.followup.ru}\n${r.followup}\n\n${q.criterion[locale]}\n${ratingLabel('technical', r.technical)}\n${ratingLabel('english', r.english)}\n${r.technicalNote}\n${r.englishNote}\n\n${q.sample.en}\n${q.sample.ru}`;
        }),
      ].join('\n\n'),
    );
  }
  return (
    <>
      <div className="atlas-page-heading">
        <div>
          <span className="atlas-eyebrow">
            {tr('ОДИН ПРОЕКТ · ТРИ СОБЕСЕДНИКА', 'ONE PROJECT · THREE INTERVIEWERS')}
          </span>
          <h2>{role.title[locale]}</h2>
          <p>
            {tr(
              'Пять вопросов с уточнениями. Сначала свой ответ, затем разбор.',
              'Five questions with follow-ups. Your answer first, then review.',
            )}
          </p>
        </div>
        <Tag tone="lilac">English · B1–B2</Tag>
      </div>
      <section className="atlas-interview-context">
        <strong>{tr('Учебный контекст', 'Training context')}</strong>
        <p>
          {tr(
            'Локальный Python HTTP-сервис и SQLite. В v2 запись возвращает 503, health — 200. Rollback возвращает v1; restore отдельно восстанавливает выбранную копию. Более поздних записей в копии нет.',
            'Local Python HTTP service and SQLite. In v2 writes return 503 while health returns 200. Rollback restores v1; restore separately recovers the selected backup. Later records are absent from that copy.',
          )}
        </p>
        <p>
          {tr(
            'Это вымышленный сценарий, не твой production-опыт. AWS, Kubernetes, реальные пользователи и бизнес-метрики здесь не проверены. I would — план; I checked — только после выполнения.',
            'This is a fictional scenario, not your production experience. AWS, Kubernetes, real users and business metrics are untested here. I would describes a plan; use I checked only after doing it.',
          )}
        </p>
        <a href={`/resources/three-role-mock-interviews.${locale}.md`} download>
          {tr('Полное пособие (Markdown)', 'Full handbook (Markdown)')}
        </a>
      </section>
      <section className="atlas-interview-card">
        {!session.started ? (
          <>
            <h3>{tr('Выбери режим и начни беседу', 'Choose a mode and start')}</h3>
            <p>
              {tr(
                'Ответы и текущий шаг сохраняются в общем прогрессе. Переключение роли не сбрасывает черновик. История хранит последние пять завершённых бесед после повтора.',
                'Answers and your current step are saved with overall progress. Switching roles preserves drafts. History retains the last five completed sessions after restarting.',
              )}
            </p>
            <div className="atlas-mode-options">
              {(['practice', 'mock'] as const).map((mode) => (
                <button type="button" key={mode} onClick={() => dispatch({ type: 'start', mode })}>
                  <strong>
                    {mode === 'practice'
                      ? tr('Тренировка', 'Practice')
                      : tr('Собеседование', 'Mock interview')}
                  </strong>
                  <span>
                    {mode === 'practice'
                      ? tr(
                          'Образец доступен после собственного ответа.',
                          'Sample available after your own answer.',
                        )
                      : tr(
                          'Образцы после пяти ответов и уточнений.',
                          'Samples after all five answers and follow-ups.',
                        )}
                  </span>
                </button>
              ))}
            </div>
          </>
        ) : session.complete ? (
          <>
            <Tag tone="green">{tr('Беседа сохранена', 'Session saved')}</Tag>
            <h3>{tr('Сравни ход мысли', 'Review your reasoning')}</h3>
            <p>
              {tr(
                'Это твои оценки по открытым критериям. Они не подтверждают квалификацию, уровень английского или готовность к работе. Другой корректный подход допустим. Повтори через три дня.',
                'These are your ratings against explicit criteria. They do not establish qualification, English proficiency or job readiness. Other correct approaches are valid. Repeat in three days.',
              )}
            </p>
            {session.responses.map((r, n) => review(r, n))}
            <div className="atlas-interview-end-actions">
              <Action onClick={exportReview} icon="download">
                {tr('Скачать разбор', 'Download review')}
              </Action>
              <Action onClick={restart} secondary icon="repeat">
                {tr('Новая попытка', 'New attempt')}
              </Action>
            </div>
          </>
        ) : (
          <>
            <div className="atlas-question-meta">
              <Tag tone="lilac">
                {session.mode === 'practice'
                  ? tr('Тренировка', 'Practice')
                  : tr('Собеседование', 'Mock interview')}
              </Tag>
              <span>
                {tr('Вопрос', 'Question')} {session.index + 1} / 5 ·{' '}
                {tr(
                  session.stage === 'question'
                    ? 'Ответ'
                    : session.stage === 'followup'
                      ? 'Уточнение'
                      : 'Саморазбор',
                  session.stage === 'question'
                    ? 'Answer'
                    : session.stage === 'followup'
                      ? 'Follow-up'
                      : 'Self-review',
                )}
              </span>
            </div>
            <h3 className="atlas-interview-question" lang="en">
              {question.question.en}
            </h3>
            <div className="atlas-question-tools">
              <Speak text={question.question.en} />
              {translationButton(`${question.id}-question`)}
            </div>
            {translated(`${question.id}-question`) && (
              <p className="atlas-translation" lang="ru">
                {question.question.ru}
              </p>
            )}
            {session.stage === 'question' ? (
              <label className="atlas-answer-label">
                {tr('Твой ответ на английском', 'Your answer in English')}
                <textarea
                  rows={6}
                  maxLength={ROLE_ANSWER_LIMIT}
                  value={response.answer}
                  onChange={(e) => dispatch({ type: 'answer', text: e.target.value })}
                  placeholder="I would first check…"
                />
              </label>
            ) : (
              <p className="atlas-own-answer">{response.answer}</p>
            )}
            {session.stage === 'question' && (
              <Recorder
                key={`${roleId}-${session.index}-answer`}
                answerLimit={ROLE_ANSWER_LIMIT}
                onTranscript={(text) =>
                  dispatch({ type: 'answer', text: text.slice(0, ROLE_ANSWER_LIMIT) })
                }
              />
            )}
            {session.stage !== 'question' && (
              <>
                <h4 lang="en">{question.followup.en}</h4>
                <div className="atlas-question-tools">
                  <Speak text={question.followup.en} />
                  {translationButton(`${question.id}-followup`)}
                </div>
                {translated(`${question.id}-followup`) && <p lang="ru">{question.followup.ru}</p>}
                {session.stage === 'followup' ? (
                  <label className="atlas-answer-label">
                    {tr('Ответь на уточнение', 'Answer the follow-up')}
                    <textarea
                      rows={4}
                      maxLength={ROLE_FOLLOWUP_LIMIT}
                      value={response.followup}
                      onChange={(e) => dispatch({ type: 'followup', text: e.target.value })}
                    />
                  </label>
                ) : (
                  <p className="atlas-own-answer">{response.followup}</p>
                )}
              </>
            )}
            {session.stage === 'followup' && (
              <Recorder
                key={`${roleId}-${session.index}-followup`}
                answerLimit={ROLE_FOLLOWUP_LIMIT}
                onTranscript={(text) =>
                  dispatch({ type: 'followup', text: text.slice(0, ROLE_FOLLOWUP_LIMIT) })
                }
              />
            )}
            {session.mode === 'practice' && (
              <>
                <button
                  type="button"
                  className="atlas-hint-button"
                  disabled={!response.answer.trim()}
                  onClick={() => dispatch({ type: 'reveal' })}
                >
                  {tr('Открыть образец после своего ответа', 'Reveal sample after your answer')}
                </button>
                {response.revealed && (
                  <div className="atlas-hint">
                    <p lang="en">{question.sample.en}</p>
                    {translationButton(`${question.id}-sample`)}
                    {translated(`${question.id}-sample`) && <p lang="ru">{question.sample.ru}</p>}
                    <p>
                      {tr(
                        'Это пример, а не единственный верный ответ. Использование образца сохраняется.',
                        'This is an example, not the only correct answer. Sample use is recorded.',
                      )}
                    </p>
                  </div>
                )}
              </>
            )}
            {session.stage === 'review' && (
              <>
                <div className="atlas-rubric">
                  <strong>{tr('Технический критерий', 'Technical criterion')}</strong>
                  <p>{question.criterion[locale]}</p>
                  <p>
                    {tr(
                      'Сравни оба своих ответа. Выбери оценки самостоятельно; приложение не анализирует текст и не присваивает квалификацию.',
                      'Compare both of your answers. Choose your own ratings; the app does not analyze your text or award qualifications.',
                    )}
                  </p>
                </div>
                {ratings(response)}
              </>
            )}
            <div className="atlas-interview-next">
              <span role="status">
                {tr(
                  'Черновик в общем прогрессе · можно вернуться позже',
                  'Draft in overall progress · resume later',
                )}
              </span>
              <Action
                onClick={next}
                disabled={
                  session.stage === 'question'
                    ? !response.answer.trim()
                    : session.stage === 'followup'
                      ? !response.followup.trim()
                      : response.technical < 0 || response.english < 0
                }
                icon="play"
              >
                {session.stage === 'question'
                  ? tr('К уточнению', 'Continue to follow-up')
                  : session.stage === 'followup'
                    ? tr('К саморазбору', 'Review your answer')
                    : session.index === 4
                      ? tr('Завершить беседу', 'Finish session')
                      : tr('Следующий вопрос', 'Next question')}
              </Action>
            </div>
          </>
        )}
      </section>
      {(session.mode !== 'mock' || session.complete) &&
        !!data.history.filter((s) => s.role === roleId).length && (
          <section className="atlas-attempt-history">
            <h3>{tr('Предыдущие беседы с этой ролью', 'Previous sessions with this role')}</h3>
            {[...data.history]
              .reverse()
              .filter((s) => s.role === roleId)
              .map((attempt, i) => (
                <details className="atlas-answer-review" key={`${attempt.finishedAt}-${i}`}>
                  <summary>
                    {new Date(attempt.finishedAt!).toLocaleString(
                      locale === 'ru' ? 'ru-RU' : 'en-GB',
                    )}{' '}
                    ·{' '}
                    {attempt.mode === 'practice'
                      ? tr('Тренировка', 'Practice')
                      : tr('Собеседование', 'Mock interview')}
                  </summary>
                  {attempt.responses.map((r, n) => review(r, n, true))}
                </details>
              ))}
          </section>
        )}
    </>
  );
}
