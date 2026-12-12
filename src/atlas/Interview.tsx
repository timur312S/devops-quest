import { useState, useEffect } from 'react';
import { Icon } from '../Icons';
import { Speak, Recorder } from '../ui';
import { useLearningActive } from '../activity';
import { Action, Tag, downloadFile } from './ui';
import type { Shared } from './ui';
import type { AtlasState } from '../atlas-model';
import { restartInterview } from '../atlas-model';
import {
  interviewStart,
  followups,
  interviewEnd,
  commonAnswerExamples,
  wordCards,
} from './content';
export function Interview({ state, update, navigate }: Shared) {
  const activeScreen = useLearningActive();
  const interview = state.interview;
  const [translation, setTranslation] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [started, setStarted] = useState(
    interview.complete || interview.answers.some((x) => x.trim()),
  );
  const [recorded, setRecorded] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!activeScreen || !started || interview.complete) return;
    const t = setInterval(() => setElapsed((x) => x + 1), 1000);
    return () => clearInterval(t);
  }, [activeScreen, started, interview.complete]);
  const prompts = [interviewStart, followups[interview.approach], interviewEnd];
  const followupExample = {
    ports: commonAnswerExamples[1],
    restart:
      'Before restarting again, I would compare the port mapping with the application logs and inspect the listening socket. I would use that evidence to choose one change, then test it.',
    network:
      'I would follow the request from host port 8080 to the published container port, then check the port and address the process listens on. Localhost inside the container is a different network context.',
  };
  const answerExamples = [
    commonAnswerExamples[0],
    followupExample[interview.approach],
    commonAnswerExamples[2],
  ];
  const followupTranslation = {
    ports:
      'В этом учебном случае я бы направил порт хоста 8080 на порт контейнера 5000. Ещё проверил бы адрес, который слушает процесс. Я бы изменил одну настройку и повторил проверку.',
    restart:
      'Перед повторным перезапуском я бы сравнил сопоставление портов с журналом приложения и проверил слушающий сокет. По этим данным выбрал бы одно изменение и проверил его.',
    network:
      'Я бы проследил запрос от порта хоста 8080 к опубликованному порту контейнера, затем проверил порт и адрес процесса. Localhost внутри контейнера относится к другой сетевой среде.',
  };
  const answerTranslations = [
    'Сначала я бы уточнил URL и воспроизвёл проблему. Затем сравнил бы опубликованный порт с портом в журнале приложения. Запущенный контейнер ещё не доказывает сетевую доступность приложения.',
    followupTranslation[interview.approach],
    'Я бы повторил тот же HTTP-запрос и проверил код статуса и тело ответа. Разработчику объяснил бы причину, своё изменение и то, что подтвердила проверка.',
  ];
  const active = prompts[interview.index];
  function edit(fn: (i: AtlasState['interview']) => AtlasState['interview']) {
    update((s) => ({ ...s, interview: fn(s.interview) }));
  }
  function next() {
    edit((i) => ({
      ...i,
      answers: i.answers.map((a, n) =>
        n === i.index && !a.trim() && recorded
          ? '[Ответ записан вслух; аудио хранится только в открытой вкладке]'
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
            `${n + 1}. ${p[0]}\n${p[1]}\n\nМой ответ:\n${interview.answers[n] || '—'}\n\nОриентир:\n${answerExamples[n]}`,
        )
        .join('\n\n---\n\n'),
    );
  }
  return (
    <>
      <div className="atlas-page-heading">
        <div>
          <span className="atlas-eyebrow">СФОРМУЛИРУЙ СВОЮ МЫСЛЬ</span>
          <h2>Теперь объясни это инженеру.</h2>
          <p>Три вопроса. Свой ответ. Понятные критерии разбора.</p>
          <p>
            <a href="/resources/three-role-mock-interviews.ru.md" download>
              Три тренировочных интервью · пособие (Markdown)
            </a>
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
          <span className="atlas-eyebrow">РОЛЬ СОБЕСЕДНИКА</span>
          <h3>DevOps engineer</h3>
          <p>«Хочу понять, как ты строишь гипотезу и чем подтверждаешь результат».</p>
          <div className="atlas-interview-context">
            <strong>Контекст</strong>
            <p>
              Учебный локальный сервис. Здесь нет DNS, TLS и облачного балансировщика. Рассказывай о
              своём учебном опыте.
            </p>
          </div>
          <div className="atlas-interview-timer">
            <Icon name="clock" size={17} />
            {Math.floor(elapsed / 60)}:{String(elapsed % 60).padStart(2, '0')}
            <span>в текущей сессии</span>
          </div>
        </aside>
        <section className="atlas-interview-card">
          {!started ? (
            <>
              <Tag tone="lilac">Выбери режим</Tag>
              <h3>
                Расскажи,
                <br />
                как ты нашёл причину.
              </h3>
              <p>
                Выбери, нужна ли помощь во время разговора. Ответь своими словами, затем сравни ход
                мысли с критериями и образцами. Автоматической AI-оценки пока нет.
              </p>
              <div className="atlas-mode-options">
                <button
                  aria-pressed={interview.mode === 'practice'}
                  onClick={() => edit((i) => ({ ...i, mode: 'practice' }))}
                >
                  <Icon name="spark" />
                  <strong>Тренировка</strong>
                  <span>Перевод, ориентир и повторная попытка.</span>
                </button>
                <button
                  aria-pressed={interview.mode === 'mock'}
                  onClick={() => edit((i) => ({ ...i, mode: 'mock' }))}
                >
                  <Icon name="mic" />
                  <strong>Собеседование</strong>
                  <span>Без образцов во время ответа. Разбор — в конце.</span>
                </button>
              </div>
              <Action onClick={() => setStarted(true)} icon="mic">
                Начать разговор
              </Action>
            </>
          ) : interview.complete ? (
            <>
              <Tag tone="green">Попытка сохранена</Tag>
              <h3>
                Посмотри на свой
                <br />
                ход мысли.
              </h3>
              <p>
                Разбор по критериям, без автоматического балла. Сравни свои ответы с ориентиром и
                выбери одну вещь для улучшения.
              </p>
              {interview.usedExample && (
                <p className="atlas-caption">
                  Во время тренировки был открыт образец. Следующую попытку попробуй без него.
                </p>
              )}
              <div className="atlas-rubric">
                <strong>Четыре опоры сильного ответа</strong>
                <ul>
                  <li>Названа наблюдаемая проблема и первый шаг проверки.</li>
                  <li>Причина связана с журналом, конфигурацией или сокетом.</li>
                  <li>Исправление подтверждено повторным запросом.</li>
                  <li>Понятно сказано, что сделано в учебном проекте.</li>
                </ul>
              </div>
              {prompts.map((p, n) => (
                <details className="atlas-answer-review" key={p[0]} open={n === 0}>
                  <summary>
                    0{n + 1} ·{' '}
                    {n === 0
                      ? 'План расследования'
                      : n === 1
                        ? 'Уточнение'
                        : 'Проверка и объяснение'}
                  </summary>
                  <p lang="en">
                    <strong>{p[0]}</strong>
                  </p>
                  <span className="atlas-subtle-label">ТВОЙ ОТВЕТ</span>
                  <p className="atlas-own-answer">{interview.answers[n] || 'Ответ не сохранён.'}</p>
                  <span className="atlas-subtle-label">ВОЗМОЖНАЯ ФОРМУЛИРОВКА</span>
                  <p lang="en">{answerExamples[n]}</p>
                  <details>
                    <summary>Перевод образца</summary>
                    <p>{answerTranslations[n]}</p>
                  </details>
                  <p className="atlas-caption">
                    Другой корректный подход допустим. Названная команда сама по себе не доказывает
                    понимание.
                  </p>
                </details>
              ))}
              <div className="atlas-interview-end-actions">
                <Action onClick={exportInterview} icon="download">
                  Скачать разбор
                </Action>
                <Action onClick={restart} secondary icon="repeat">
                  Попробовать ещё раз
                </Action>
              </div>
              <button className="atlas-inline-link" onClick={() => navigate('lab')}>
                Вернуться к проверке в лаборатории ↗
              </button>
            </>
          ) : (
            <>
              <div className="atlas-question-meta">
                <Tag tone="lilac">
                  {interview.mode === 'practice' ? 'Тренировка' : 'Собеседование'}
                </Tag>
                <span>ВОПРОС {interview.index + 1} / 3</span>
              </div>
              <h3 className="atlas-interview-question" lang="en">
                {active[0]}
              </h3>
              <div className="atlas-question-tools">
                <Speak text={active[0]} />
                {interview.mode === 'practice' && (
                  <button className="atlas-inline-link" onClick={() => setTranslation((x) => !x)}>
                    {translation ? 'Скрыть перевод' : 'Перевод вопроса'}
                  </button>
                )}
              </div>
              {translation && <p className="atlas-translation">{active[1]}</p>}
              {interview.index === 0 && (
                <fieldset className="atlas-approach">
                  <legend>Какой подход ты развернёшь в ответе?</legend>
                  {[
                    ['ports', 'Сравнить порты и журнал'],
                    ['restart', 'Начать с перезапуска'],
                    ['network', 'Проверить путь соединения'],
                  ].map(([id, title]) => (
                    <label key={id}>
                      <input
                        type="radio"
                        name="approach"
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
                  <small>Выбор меняет следующее уточнение, а не оценивает правильность.</small>
                </fieldset>
              )}
              <label className="atlas-answer-label" htmlFor="atlas-answer">
                Твой ответ <span>Текстом или вслух</span>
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
                <Recorder key={interview.index} onRecorded={() => setRecorded(true)} />
              </div>
              {interview.mode === 'practice' && (
                <>
                  <button
                    className="atlas-hint-button"
                    onClick={() => {
                      setShowExample((x) => !x);
                      edit((i) => ({ ...i, usedExample: true }));
                    }}
                  >
                    <Icon name="spark" size={17} />
                    {showExample ? 'Скрыть ориентир' : 'Помоги построить ответ'}
                  </button>
                  {showExample && (
                    <div className="atlas-hint">
                      <strong>Наблюдение → проверка → вывод</strong>
                      <p lang="en">{answerExamples[interview.index]}</p>
                      <p>{answerTranslations[interview.index]}</p>
                      <p>Используй это как опору. Следующую попытку сформулируй своими словами.</p>
                    </div>
                  )}
                </>
              )}
              <div className="atlas-interview-next">
                <span>Черновик сохраняется локально</span>
                <Action
                  disabled={!interview.answers[interview.index].trim() && !recorded}
                  onClick={next}
                  icon={interview.index === 2 ? 'check' : 'play'}
                >
                  {interview.index === 2 ? 'Перейти к разбору' : 'Следующий вопрос'}
                </Action>
              </div>
            </>
          )}
        </section>
      </div>
      {!!interview.history?.length && (
        <section className="atlas-attempt-history">
          <div className="atlas-section-header">
            <h3>Предыдущие попытки</h3>
            <span>ПОСЛЕДНИЕ ПЯТЬ СОХРАНЕНЫ ЛОКАЛЬНО</span>
          </div>
          {[...interview.history].reverse().map((attempt, n) => (
            <details className="atlas-answer-review" key={`${attempt.finishedAt}-${n}`}>
              <summary>
                {attempt.mode === 'mock' ? 'Собеседование' : 'Тренировка'} ·{' '}
                {new Date(attempt.finishedAt).toLocaleDateString('ru-RU')} ·{' '}
                {attempt.usedExample ? 'с образцом' : 'без образца'}
              </summary>
              {[interviewStart, followups[attempt.approach], interviewEnd].map((prompt, j) => (
                <div key={j}>
                  <p lang="en">
                    <strong>{prompt[0]}</strong>
                  </p>
                  <p className="atlas-own-answer">{attempt.answers[j]}</p>
                </div>
              ))}
            </details>
          ))}
        </section>
      )}
      <section className="atlas-word-section">
        <div className="atlas-section-header">
          <h3>Слова, которые пригодятся</h3>
          <span>ПРОИЗНЕСИ В СВОЁМ ПРЕДЛОЖЕНИИ</span>
        </div>
        <div className="atlas-word-grid">
          {wordCards.map(([word, meaning, example]) => (
            <article key={word}>
              <div>
                <h4 lang="en">{word}</h4>
                <Speak text={word} label="Звук" />
              </div>
              <span>{meaning}</span>
              <p lang="en">{example}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
