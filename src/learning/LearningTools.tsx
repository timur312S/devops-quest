import { useLocale } from '../i18n';
import { useLearningText } from './screen-locale';
import { useEffect, useRef, useState } from 'react';
import {
  reviewSelection,
  emptyDeck,
  findMaterials,
  parseDeck,
  persistDeck,
  rateTerm,
  REVIEW_KEY,
  terms,
  getCatalog,
  getTerms,
} from './engine';
import type { Deck } from './engine';
import { termId } from './entry';
import type { LearningEntry } from './entry';
import type { Grade } from 'ts-fsrs';
import catalog from './catalog.json';
import { downloadFile } from '../atlas/ui';
import { Speak } from '../ui';
import './tools.css';
const labels: Record<string, string> = { lesson: 'Урок', question: 'Интервью', word: 'Английский' };
export function LearningTools({
  onBack,
  onLesson,
  onQuestion,
  entry,
}: {
  onBack: () => void;
  onLesson: (day: number) => void;
  onQuestion: (id: string) => void;
  entry?: LearningEntry;
}) {
  const tr = useLearningText();
  const { locale } = useLocale();
  const [tab, setTab] = useState<'search' | 'review'>(entry?.tab ?? 'search');
  const [focused, setFocused] = useState(!!entry?.words?.length);
  const [query, setQuery] = useState(''),
    [kind, setKind] = useState('all');
  const [results, setResults] = useState<{ count: number; items: typeof catalog }>({
    count: 0,
    items: [],
  });
  const [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  const [selectedSource, setSelected] = useState<(typeof catalog)[number] | null>(null);
  const selected =
    selectedSource &&
    (getCatalog(locale).find((item) => item.id === selectedSource.id) ?? selectedSource);
  const [deck, setDeck] = useState<Deck>(emptyDeck),
    [ready, setReady] = useState(false);
  const [revealed, setRevealed] = useState(false),
    [notice, setNotice] = useState('');
  const [pending, setPending] = useState<Deck | null>(null),
    [undo, setUndo] = useState<Deck | null>(null);
  const [clock, setClock] = useState(() => Date.now());
  const [recoveryRaw, setRecoveryRaw] = useState('');
  const input = useRef<HTMLInputElement>(null);
  const answer = useRef<HTMLElement>(null);
  useEffect(() => {
    if (selected) answer.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [selected]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(REVIEW_KEY);
      if (raw) {
        setRecoveryRaw(raw);
        setDeck(parseDeck(raw));
        setRecoveryRaw('');
      }
    } catch {
      setNotice(
        tr(
          'Не удалось прочитать повторения. Прежние данные не заменены. Перед новой попыткой сохрани резервную копию.',
        ),
      );
    }
    setReady(true);
    const timer = setInterval(() => setClock(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let active = true;
    if (!query.trim()) {
      setResults({ count: 0, items: [] });
      setBusy(false);
      return;
    }
    setBusy(true);
    setError('');
    const timer = setTimeout(() => {
      findMaterials(query, kind, locale)
        .then((r) => {
          if (active) {
            setResults(r);
            setBusy(false);
          }
        })
        .catch(() => {
          if (active) {
            setError(tr('Поиск не загрузился. Измени запрос и попробуй снова.'));
            setBusy(false);
          }
        });
    }, 180);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query, kind, locale]);
  const scope = focused ? entry?.words?.map(termId) : undefined;
  const {
    due,
    introduced,
    next: nextSource,
    upcoming,
    pool,
  } = reviewSelection(deck, new Date(clock), scope);
  const next =
    nextSource && (getTerms(locale).find((item) => item.id === nextSource.id) ?? nextSource);
  useEffect(() => setRevealed(false), [next?.id]);
  const save = (value: Deck) => {
    try {
      persistDeck(localStorage, value);
      setNotice(tr('Повторения сохранены на этом устройстве.'));
    } catch {
      setNotice(tr('Браузер не сохранил данные. Скачай JSON перед закрытием.'));
    }
    setDeck(value);
    setClock(Date.now());
    setRevealed(false);
  };
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus({ preventScroll: true });
  }, [tab]);
  return (
    <section className="learning-tools">
      <button className="atlas-inline-link" onClick={onBack}>
        {tr('← К обучению')}
      </button>
      <span className="atlas-eyebrow">{tr('DEVOPS PRACTICE / ИНСТРУМЕНТЫ ОБУЧЕНИЯ')}</span>
      <h1 ref={heading} tabIndex={-1}>
        {tab === 'review' ? tr('Повторить английский') : tr('Найти учебный материал')}
      </h1>
      <p>
        {tab === 'review'
          ? tr('Термины из курса, рабочие фразы и интервальное повторение.')
          : tr('Уроки, вопросы интервью и термины в одном поиске.')}
      </p>
      <div className="week-switch" aria-label={tr('Инструменты')}>
        <button aria-pressed={tab === 'search'} onClick={() => setTab('search')}>
          {tr('Поиск по материалам')}
        </button>
        <button aria-pressed={tab === 'review'} onClick={() => setTab('review')}>
          {tr('Повторить английский')}
        </button>
      </div>
      {tab === 'search' ? (
        <>
          <label className="week-field">
            {tr('Что хочешь разобрать?')}
            <input
              type="search"
              value={query}
              maxLength={150}
              placeholder={tr('Например: readiness, Terraform, процесс')}
              onChange={(e) => {
                setQuery(e.target.value);
                setSelected(null);
              }}
            />
          </label>
          <label>
            {tr('Раздел')}{' '}
            <select value={kind} onChange={(e) => setKind(e.target.value)}>
              <option value="all">{tr('Все материалы')}</option>
              <option value="lesson">{tr('90 уроков')}</option>
              <option value="question">{tr('Вопросы интервью')}</option>
              <option value="word">{tr('Английские термины')}</option>
            </select>
          </label>
          {!query && (
            <p>
              {tr(
                'Ищи на русском или английском. В индексе 90 уроков, 146 вопросов и 273 термина. Поиск локальный, без отправки запросов на сервер.',
              )}
            </p>
          )}
          <p role="status">
            {busy
              ? tr('Ищем…')
              : query
                ? tr('Найдено: {0}. Показано: {1}.', results.count, results.items.length)
                : ''}
          </p>
          {error && <p role="alert">{tr(error)}</p>}
          <div className="learning-results">
            {!busy &&
              results.items.map((r) => (
                <button
                  key={r.id}
                  onClick={() => (r.kind === 'lesson' ? onLesson(r.day) : setSelected(r))}
                >
                  <small>
                    {tr(labels[r.kind])}{' '}
                    {r.kind === 'lesson' ? tr('· День {0}', r.day) : `· ${r.id}`}
                  </small>
                  <strong>{r.title}</strong>
                  <span>{r.body.slice(0, 160)}…</span>
                </button>
              ))}
          </div>
          {selected && (
            <article ref={answer} className="learning-answer" aria-label={tr('Выбранный материал')}>
              <button className="atlas-inline-link" onClick={() => setSelected(null)}>
                {tr('Закрыть разбор')}
              </button>
              <h2>{selected.title}</h2>
              <p>{selected.body}</p>
              <h3>{selected.kind === 'word' ? tr('Значение') : tr('Пример ответа')}</h3>
              <p>{selected.answer}</p>
              <p>{selected.translation}</p>
              <p>{selected.logic}</p>
              {selected.kind === 'question' && (
                <button className="atlas-button" onClick={() => onQuestion(selected.id)}>
                  {tr('Ответить на этот вопрос')}
                </button>
              )}
              {selected.kind === 'question' && (
                <p>
                  {tr(
                    'В тренировке сначала ответь сам. Свободный ответ оценивается по критериям, а не автоматически.',
                  )}
                </p>
              )}
            </article>
          )}
        </>
      ) : (
        <>
          {focused && (
            <div className="review-scope">
              <strong>
                {tr('Слова занятия') + ' '}
                {entry?.day} · {pool.length}
                {' ' + tr('терминов')}
              </strong>
              <button className="atlas-inline-link" onClick={() => setFocused(false)}>
                {tr('Перейти ко всем словам')}
              </button>
            </div>
          )}
          <p className="review-instruction">
            {tr(
              'Сначала произнеси термин, объясни значение и составь свою рабочую фразу. Затем открой ответ.',
            )}
          </p>
          <dl className="review-stats">
            <div>
              <dt>{tr('К повторению')}</dt>
              <dd>{due.length}</dd>
            </div>
            <div>
              <dt>{tr('Всего в изучении')}</dt>
              <dd>
                {Object.keys(deck.cards).length}
                <small> / {terms.length}</small>
              </dd>
            </div>
            <div>
              <dt>{tr('Новых сегодня')}</dt>
              <dd>
                {introduced}
                <small> / 10</small>
              </dd>
            </div>
          </dl>
          {ready && next ? (
            <article className="learning-flashcard" key={next.id}>
              <div className="review-card-top">
                <small>{deck.cards[next.id] ? tr('ПОВТОРЕНИЕ') : tr('НОВОЕ СЛОВО')}</small>
                <span>{revealed ? tr('02 / Сверь ответ') : tr('01 / Вспомни сам')}</span>
              </div>
              <h2>{next.title}</h2>
              <Speak text={next.title} />
              {!revealed ? (
                <button className="atlas-button" onClick={() => setRevealed(true)}>
                  {tr('Показать значение и пример')}
                </button>
              ) : (
                <>
                  <div className="review-reveal-label">{tr('ЗНАЧЕНИЕ И ПРИМЕР')}</div>
                  <h3>{next.answer}</h3>
                  <p>{next.logic}</p>
                  {next.translation && <p>{next.translation}</p>}
                  <fieldset>
                    <legend>{tr('Насколько уверенно вспомнил до показа ответа?')}</legend>
                    <div className="week-switch review-ratings">
                      {(
                        [tr('Не вспомнил'), tr('С трудом'), tr('Вспомнил'), tr('Легко')] as const
                      ).map((label, i) => (
                        <button
                          key={label}
                          onClick={() => {
                            setUndo(deck);
                            save(rateTerm(deck, next.id, (i + 1) as Grade));
                          }}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                </>
              )}
            </article>
          ) : (
            <p role="status">
              {tr('На сейчас всё.')}{' '}
              {upcoming
                ? tr(
                    'Следующее повторение: {0}.',
                    deck.cards[upcoming.id].due.toLocaleString(locale === 'en' ? 'en-GB' : 'ru-RU'),
                  )
                : introduced >= 10
                  ? tr(
                      'Сегодня уже добавлено 10 новых слов. Новые будут доступны завтра по времени этого устройства.',
                    )
                  : tr('В этом наборе пока нет доступных слов.')}{' '}
              {tr('Можно вернуться к уроку или выбрать все слова.')}
            </p>
          )}
          {undo && (
            <button
              onClick={() => {
                save(undo);
                setUndo(null);
              }}
            >
              {tr('Отменить последнюю оценку')}
            </button>
          )}
          <details>
            <summary>{tr('Как работает расписание?')}</summary>
            <p>
              {tr(
                'FSRS рассчитывает срок по твоей оценке воспоминания. Это самооценка, а не проверка технического навыка.',
              )}
            </p>
            <p>
              {tr(
                'Не вспомнил — короткий возврат к слову. Более уверенное воспоминание влияет на следующий интервал. Термины из уроков объединены без повторения одинакового английского написания. Оценка честно описывает попытку до открытия ответа.',
              )}
            </p>
            <ul>
              {Object.entries(deck.cards)
                .slice(-10)
                .map(([id, c]) => (
                  <li key={id}>
                    {terms.find((t) => t.id === id)?.title}:{' '}
                    {c.due.toLocaleString(locale === 'en' ? 'en-GB' : 'ru-RU')}
                  </li>
                ))}
            </ul>
          </details>
          <div className="week-switch">
            <button
              onClick={() =>
                downloadFile(
                  'devops-quest-english-fsrs.json',
                  JSON.stringify(deck, null, 2),
                  'application/json',
                )
              }
            >
              {tr('Скачать повторения JSON')}
            </button>
            <button onClick={() => input.current?.click()}>{tr('Восстановить повторения')}</button>
          </div>
          <input
            ref={input}
            hidden
            type="file"
            accept=".json,application/json"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              try {
                if (file.size > 1000000) throw new Error(tr('Слишком большой файл.'));
                setPending(parseDeck(await file.text()));
              } catch {
                setNotice(tr('Файл не принят. Текущий прогресс не изменён.'));
              }
            }}
          />
          {pending && (
            <div role="alert">
              <p>
                {tr('Заменить только английские повторения? В файле карточек:')}{' '}
                {Object.keys(pending.cards).length}
                {tr(
                  '. Курс и библиотека не изменятся. Текущую версию можно скачать перед заменой.',
                )}
              </p>
              <button
                onClick={() => {
                  setUndo(deck);
                  save(pending);
                  setPending(null);
                }}
              >
                {tr('Заменить повторения')}
              </button>
              <button onClick={() => setPending(null)}>{tr('Отмена')}</button>
            </div>
          )}
        </>
      )}
      {notice && <p role="status">{tr(notice)}</p>}
      {recoveryRaw && (
        <button
          onClick={() =>
            downloadFile('devops-quest-english-recovery.json', recoveryRaw, 'application/json')
          }
        >
          {tr('Скачать непрочитанные данные')}
        </button>
      )}
    </section>
  );
}
