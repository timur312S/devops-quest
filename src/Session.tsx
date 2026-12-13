import { libraryFor } from './locales/library-data';
import { useLibraryCopy } from './locales/library-copy';
import { useEffect, useRef, useState } from 'react';
import { byId, chapterFor, phrases, vocabulary, itemType, sources } from './data';
import { getFigures } from './learning/content-locale';
import type { Progress, Grade } from './core';
import { Icon } from './Icons';
import { Speak, Recorder, Pill } from './ui';
export function Session({
  ids,
  progress,
  onDraft,
  onRate,
  onFinish,
}: {
  ids: string[];
  progress: Progress;
  onDraft: (id: string, text: string) => void;
  onRate: (id: string, grade: Grade, scores?: { technical?: number; english?: number }) => void;
  onFinish: () => void;
}) {
  const { tr, locale } = useLibraryCopy();
  const figureMetadata = getFigures(locale);
  const { byId, itemType } = libraryFor(locale);

  const [index, setIndex] = useState(0),
    [results, setResults] = useState<Grade[]>([]);
  const container = useRef<HTMLDivElement>(null);
  useEffect(() => {
    container.current?.closest('dialog')?.scrollTo({ top: 0 });
  }, [index]);
  const id = ids[index];
  if (!id)
    return (
      <div className="session-finish" ref={container}>
        <div className="finish-symbol">
          <Icon name="check" size={40} />
        </div>
        <Pill tone="lime">{tr('Занятие завершено')}</Pill>
        <h2>
          {tr(' Хорошая работа. ')}
          <br />
          {tr(' Теперь дай знаниям время. ')}
        </h2>
        <p>
          {results.length}
          {tr(' заданий · самостоятельно: ')}
          {results.filter((x) => x === 'good').length}
          {tr(' · с подсказкой: ')}
          {results.filter((x) => x === 'hint').length}
          {tr(' · повторить:')} {results.filter((x) => x === 'again').length}
        </p>
        <p className="muted">
          {tr(
            ' Это твоя самооценка. Следующее повторение покажет, что удалось сохранить в памяти. ',
          )}
        </p>
        <button className="button" onClick={onFinish}>
          {tr(' Завершить занятие ')}
        </button>
      </div>
    );
  function finish(grade: Grade, scores?: { technical?: number; english?: number }) {
    onRate(id, grade, scores);
    setResults([...results, grade]);
    setIndex(index + 1);
  }
  return (
    <div className="session-body" ref={container}>
      <div className="exercise-meta">
        <Pill>{itemType(id)}</Pill>
        <span>
          {index + 1}
          {tr(' из ')}
          {ids.length}
        </span>
      </div>
      <div className="progress-track">
        <span style={{ width: `${(index / ids.length) * 100}%` }} />
      </div>
      {byId[id] ? (
        <QuestionCard
          key={id}
          id={id}
          draft={progress.drafts[id] ?? ''}
          onDraft={(text) => onDraft(id, text)}
          onFinish={finish}
        />
      ) : (
        <LanguageCard key={id} id={id} onFinish={finish} />
      )}
    </div>
  );
}
function QuestionCard({
  id,
  draft,
  onDraft,
  onFinish,
}: {
  id: string;
  draft: string;
  onDraft: (text: string) => void;
  onFinish: (grade: Grade, scores?: { technical?: number; english?: number }) => void;
}) {
  const { tr, locale } = useLibraryCopy();
  const figureMetadata = getFigures(locale);
  const { byId, chapterFor, sources } = libraryFor(locale);

  const q = byId[id],
    chapter = chapterFor(id);
  const [translation, setTranslation] = useState(false),
    [revealed, setRevealed] = useState(false),
    [hint, setHint] = useState(false),
    [spoken, setSpoken] = useState(false),
    [technical, setTechnical] = useState<number | undefined>(),
    [english, setEnglish] = useState<number | undefined>();
  const [followup, setFollowup] = useState(false),
    [practice, setPractice] = useState(false);
  const followIndex = (Number(id.slice(1)) - 1) % q.followups.length;
  const follow = q.followups[followIndex];
  return (
    <>
      <p className="eyebrow">{chapter?.title}</p>
      <h2 className="question-title" lang="en">
        {q.en}
      </h2>
      <div className="question-tools">
        <button className="text-button" onClick={() => setTranslation(!translation)}>
          <Icon name="language" size={18} />
          {translation ? tr('Скрыть перевод') : tr('Показать перевод')}
        </button>
        <Speak text={q.en} label={tr('Послушать вопрос')} />
      </div>
      {translation && <p className="translation">{q.ru}</p>}
      {!revealed ? (
        <>
          <p className="muted">
            {tr(
              ' Попробуй объяснить своими словами. Можно начать по-русски, затем повторить на английском. ',
            )}
          </p>
          <label className="field-label" htmlFor="own-answer">
            {tr(' Твой ответ или короткие опорные мысли ')}
          </label>
          <textarea
            id="own-answer"
            value={draft}
            maxLength={12000}
            onChange={(e) => onDraft(e.target.value)}
            placeholder={tr('Что это делает? Кто выполняет действие? Как я проверю результат?')}
            rows={4}
          />
          <Recorder onRecorded={() => setSpoken(true)} onTranscript={onDraft} />
          <label className="check-line">
            <input type="checkbox" checked={spoken} onChange={(e) => setSpoken(e.target.checked)} />
            {tr(' Я ответил вслух без записи ')}
          </label>
          <div className="exercise-actions">
            <button
              className="button"
              disabled={draft.trim().length < 12 && !spoken}
              onClick={() => setRevealed(true)}
            >
              {tr(' Сравнить с разбором ')}
            </button>
            <button
              className="text-button"
              onClick={() => {
                setHint(true);
                setRevealed(true);
              }}
            >
              {tr(' Пока не знаю — объясни ')}
            </button>
          </div>
        </>
      ) : (
        <>
          <section className="explanation">
            <span className="eyebrow">{tr('ПОНИМАЕМ МЕХАНИЗМ')}</span>
            <p>{q.mechanism}</p>
          </section>
          {chapter && chapter.figures.length > 0 && (
            <details className="lesson-diagrams">
              <summary>{tr('Посмотреть схемы этой темы')}</summary>
              {chapter.figures.map((key) => {
                const meta = figureMetadata.find((m) => m.key === key);
                return (
                  <figure key={key}>
                    <img
                      src={`${locale === 'en' ? '/illustrations-en/' : '/illustrations/'}${key}.svg`}
                      alt={meta?.title ?? key}
                      loading="lazy"
                    />
                    <figcaption>
                      <strong>{meta?.title}</strong>
                      <p>{meta?.shown}</p>
                      <p>
                        <strong>{tr('Как читать.')}</strong> {meta?.how}
                      </p>
                    </figcaption>
                    <a
                      href={`${locale === 'en' ? '/illustrations-en/' : '/illustrations/'}${key}.svg`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {tr(' Открыть схему крупно ')}
                    </a>
                  </figure>
                );
              })}
            </details>
          )}
          <section className="answer-pair">
            <div>
              <div className="section-line">
                <h3>{tr('Как можно ответить')}</h3>
                <Speak text={q.answer} />
              </div>
              <p lang="en" className="english-answer">
                {q.answer}
              </p>
            </div>
            <details>
              <summary>{tr('Перевод ответа')}</summary>
              <p>{q.translation}</p>
            </details>
          </section>
          <p>
            <strong>{tr('Почему ответ подходит.')}</strong> {q.logic}
          </p>
          {q.extra && (
            <details>
              <summary>{tr('Уточнения и границы ответа')}</summary>
              <p style={{ whiteSpace: 'pre-line' }}>{q.extra}</p>
            </details>
          )}
          {q.sourceIds && (
            <details>
              <summary>{tr('Источники и редакционная проверка')}</summary>
              <p>
                {tr(' Проверено: ')}
                {q.reviewedAt}. {q.sourceQuestion}
              </p>
              {q.attribution && <p>{q.attribution}</p>}
              <ul>
                {q.sourceIds.map((sourceId) => (
                  <li key={sourceId}>
                    <a href={sources[sourceId]?.url} target="_blank" rel="noreferrer">
                      {sources[sourceId]?.title}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
          <p className="mistake">
            <strong>{tr('Типичная ошибка.')}</strong> {q.weak}
          </p>
          <section className="followup">
            <Pill tone="purple">{tr('Уточнение интервьюера')}</Pill>
            <h3 lang="en">{follow[0]}</h3>
            <p>{follow[1]}</p>
            <button className="text-button" onClick={() => setFollowup(!followup)}>
              {followup ? tr('Скрыть подсказку') : tr('Я попробовал — показать подсказку')}
            </button>
            {followup && <p className="translation">{follow[2]}</p>}
          </section>
          <details>
            <summary>{tr('Маленькая практика')}</summary>
            <p>{q.task}</p>
            <button className="text-button" onClick={() => setPractice(!practice)}>
              {practice ? tr('Скрыть ориентир') : tr('Проверить себя')}
            </button>
            {practice && <p>{q.solution}</p>}
          </details>
          <div className="self-grade">
            <h3>{tr('Как получилось у тебя?')}</h3>
            <p className="muted">
              {tr(
                ' Оцени свой первый ответ, до чтения образца. Приложение не проверяет его автоматически. ',
              )}
            </p>
            <Score label={tr('Понимание техники')} value={technical} onChange={setTechnical} />
            <Score label={tr('Объяснение на английском')} value={english} onChange={setEnglish} />
            {hint && (
              <p className="notice">
                {tr(
                  ' Сегодня использована подсказка. Самостоятельный ответ проверим на следующем повторении. ',
                )}
              </p>
            )}
            <div className="grade-buttons">
              <button
                className="button secondary"
                disabled={technical === undefined || english === undefined}
                onClick={() => onFinish('again', { technical, english })}
              >
                {tr(' Нужно повторить ')}
              </button>
              <button
                className="button secondary"
                disabled={technical === undefined || english === undefined}
                onClick={() => onFinish('hint', { technical, english })}
              >
                {tr(' С подсказкой ')}
              </button>
              <button
                className="button"
                disabled={hint || technical !== 2 || english === undefined}
                onClick={() => onFinish('good', { technical, english })}
              >
                {tr(' Объяснил сам ')}
              </button>
            </div>
            {chapter && (
              <details>
                <summary>{tr('Документация по теме')}</summary>
                <ul>
                  {chapter.sources.map((id) => (
                    <li key={id}>
                      <a href={sources[id]?.url} target="_blank" rel="noreferrer">
                        {sources[id]?.title}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </>
      )}
    </>
  );
}
export function Score({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number | undefined;
  onChange: (n: number) => void;
}) {
  const { tr, locale } = useLibraryCopy();
  const figureMetadata = getFigures(locale);

  return (
    <fieldset className="score">
      <legend>{label}</legend>
      {[tr('Пока трудно'), tr('С опорой'), tr('Самостоятельно')].map((text, n) => (
        <label className={value === n ? 'selected' : ''} key={text}>
          <input type="radio" checked={value === n} onChange={() => onChange(n)} name={label} />
          {text}
        </label>
      ))}
    </fieldset>
  );
}
function LanguageCard({ id, onFinish }: { id: string; onFinish: (grade: Grade) => void }) {
  const { tr, locale } = useLibraryCopy();
  const figureMetadata = getFigures(locale);
  const { phrases, vocabulary } = libraryFor(locale);

  const word = vocabulary.find((w) => w.id === id),
    phrase = phrases.find((p) => p.id === id);
  const [reveal, setReveal] = useState(false),
    [attempt, setAttempt] = useState('');
  if (!word && !phrase) return <p>{tr('Карточка не найдена.')}</p>;
  const term = word?.term ?? phrase!.en,
    ru = locale === 'en' && word ? word.definition : (word?.ru ?? phrase!.ru);
  return (
    <>
      <p className="eyebrow">{word?.category ?? tr('Естественная речь на интервью')}</p>
      <h2 className="vocabulary-term" lang="en">
        {term}
      </h2>
      <Speak text={term} />
      {!reveal ? (
        <>
          <p>{tr('Вспомни значение и составь своё предложение вслух или письменно.')}</p>
          <label className="field-label" htmlFor="word-answer">
            {tr(' Мой вариант ')}
          </label>
          <textarea
            id="word-answer"
            rows={3}
            value={attempt}
            maxLength={2000}
            onChange={(e) => setAttempt(e.target.value)}
            placeholder={tr('Значение или своё предложение…')}
          />
          <div className="exercise-actions">
            <button className="button" onClick={() => setReveal(true)}>
              {tr(' Показать разбор ')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="word-meaning">{ru}</p>
          {phrase && <p>{phrase.when}</p>}
          <section className="answer-pair">
            <Speak text={word?.example ?? phrase!.example} />
            <p className="english-answer" lang="en">
              {word?.example ?? phrase!.example}
            </p>
            {word && <p className="translation">{word.translation}</p>}
            {phrase && <p className="muted">{phrase.caution}</p>}
          </section>
          <p className="muted">
            {tr(
              ' Сравни со своей первой попыткой. Затем произнеси собственное предложение без текста. Озвучивание зависит от голосов браузера. ',
            )}
          </p>
          <div className="grade-buttons">
            <button className="button secondary" onClick={() => onFinish('again')}>
              {tr(' Не вспомнил ')}
            </button>
            <button className="button secondary" onClick={() => onFinish('hint')}>
              {tr(' Узнал с подсказкой ')}
            </button>
            <button className="button" onClick={() => onFinish('good')}>
              {tr(' Вспомнил сам ')}
            </button>
          </div>
        </>
      )}
    </>
  );
}
