import { useEffect, useMemo, useRef, useState } from 'react';
import {
  allIds,
  byId,
  cases,
  chapters,
  chapterFor,
  itemTitle,
  itemType,
  mocks,
  phrases,
  practices,
  questions,
  sources,
  vocabulary,
} from './data';
import {
  blankProgress,
  dayKey,
  isEstablished,
  parseProgress,
  rate,
  selectSession,
  shiftDay,
  streak,
  STORAGE_KEY,
} from './core';
import type { Grade, Progress } from './core';
import { Icon } from './Icons';
import { Empty, Modal, Pill, Speak } from './ui';
import { Session } from './Session';
import { CourseRoute, CourseLesson, lessons } from './Course';
import { Grammar } from './Grammar';
import {
  loadProgress,
  RECOVERY_KEY,
  replaceProgress,
  undoProgressImport,
  BEFORE_IMPORT_KEY,
  ProgressImportError,
} from './storage';
import { CaseExercise, CodeExercise, MockInterview } from './Practice';
type View = 'today' | 'route' | 'practice' | 'english' | 'interview' | 'progress';
const nav: { id: View; label: string; icon: string }[] = [
  { id: 'today', label: 'Сегодня', icon: 'home' },
  { id: 'route', label: 'Маршрут', icon: 'route' },
  { id: 'practice', label: 'Практика', icon: 'code' },
  { id: 'english', label: 'Английский', icon: 'language' },
  { id: 'interview', label: 'Интервью', icon: 'chat' },
  { id: 'progress', label: 'Прогресс', icon: 'chart' },
];
function readInitial() {
  try {
    return loadProgress(localStorage);
  } catch {
    return blankProgress();
  }
}
function countWord(n: number, forms: string[]) {
  return `${n} ${forms[n % 10 === 1 && n % 100 !== 11 ? 0 : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 1 : 2]}`;
}
export function App({ initialQuestionId }: { initialQuestionId?: string } = {}) {
  const [progress, setProgress] = useState<Progress>(readInitial),
    [view, setView] = useState<View>(initialQuestionId ? 'practice' : 'today'),
    [session, setSession] = useState<string[] | null>(
      initialQuestionId && questions.some((q) => q.id === initialQuestionId)
        ? [initialQuestionId]
        : null,
    ),
    [caseId, setCaseId] = useState<string | null>(null),
    [code, setCode] = useState<number | null>(null),
    [mockId, setMockId] = useState<string | null>(null),
    [lessonId, setLessonId] = useState<string | null>(null),
    [notice, setNotice] = useState(''),
    [menu, setMenu] = useState(false);
  const [query, setQuery] = useState(''),
    [filter, setFilter] = useState('all'),
    [practiceTab, setPracticeTab] = useState('questions'),
    [englishTab, setEnglishTab] = useState('words');
  const importRef = useRef<HTMLInputElement>(null),
    headingRef = useRef<HTMLHeadingElement>(null);
  const [importBlocked, setImportBlocked] = useState('');
  const today = dayKey();
  const [canUndoImport, setCanUndoImport] = useState(() => {
    try {
      return !!localStorage.getItem(BEFORE_IMPORT_KEY);
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      setNotice('Браузер не смог сохранить прогресс. Сделай экспорт в разделе «Прогресс».');
    }
  }, [progress]);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 6500);
    return () => clearTimeout(timer);
  }, [notice]);
  useEffect(() => {
    setQuery('');
    setFilter('all');
    setMenu(false);
    window.scrollTo({ top: 0, behavior: 'instant' });
    headingRef.current?.focus();
  }, [view]);
  function draft(id: string, text: string) {
    setProgress((p) => ({ ...p, drafts: { ...p.drafts, [id]: text.slice(-12000) } }));
  }
  function saveRate(id: string, grade: Grade, scores?: { technical?: number; english?: number }) {
    setProgress((p) => rate(p, id, grade, dayKey(), scores));
  }
  function start(ids: string[]) {
    if (ids.length) setSession(ids);
    else setNotice('На сегодня повторений нет. Выбери новую тему в маршруте.');
  }
  function open(id: string) {
    if (id.startsWith('L')) {
      setLessonId(id);
      return;
    }
    if (byId[id] || id.startsWith('W') || id.startsWith('E')) start([id]);
    else if (id.startsWith('K')) setCaseId(id);
    else if (id.startsWith('M')) setMockId(id);
  }
  function bookmark(id: string) {
    setProgress((p) => ({
      ...p,
      bookmarks: p.bookmarks.includes(id)
        ? p.bookmarks.filter((x) => x !== id)
        : [...p.bookmarks, id],
    }));
  }
  function downloadRecovery() {
    try {
      const raw = localStorage.getItem(RECOVERY_KEY);
      if (!raw) return;
      const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'devops-quest-recovery.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setNotice('Не удалось прочитать резервную запись.');
    }
  }
  function exportProgress() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(progress, null, 2)], { type: 'application/json' }),
    );
    const a = document.createElement('a');
    a.href = url;
    a.download = `devops-quest-progress-${today}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setNotice('Экспорт содержит прогресс и текстовые заметки. Аудиозаписей в нём нет.');
  }
  async function importProgress(file?: File) {
    if (!file) return;
    try {
      if (file.size > 2_000_000) throw new Error('Максимальный размер файла — 2 МБ.');
      const next = parseProgress(await file.text());
      if (!window.confirm('Импорт заменит текущий прогресс на этом устройстве. Продолжить?'))
        return;
      setProgress(replaceProgress(localStorage, progress, next));
      setCanUndoImport(true);
      setNotice('Прогресс восстановлен. Предыдущую запись можно вернуть в разделе «Прогресс».');
    } catch (e) {
      if (e instanceof ProgressImportError) setImportBlocked(e.message);
      setNotice(e instanceof Error ? e.message : 'Не удалось прочитать файл.');
    } finally {
      if (importRef.current) importRef.current.value = '';
    }
  }
  function undoImport() {
    try {
      setProgress(undoProgressImport(localStorage));
      setCanUndoImport(false);
      setNotice('Запись до импорта восстановлена.');
    } catch (error) {
      if (error instanceof ProgressImportError) setImportBlocked(error.message);
      setNotice(
        error instanceof Error ? error.message : 'Не удалось восстановить резервную запись.',
      );
    }
  }
  const techIds = questions.map((q) => q.id),
    due = techIds.filter((id) => progress.reviews[id]?.due <= today),
    nextIds = selectSession(techIds, progress),
    todayCount = progress.activity[today] ?? 0;
  const courseDone = lessons.filter((l) => progress.reviews[l.id]?.grade === 'good').length;
  const nextLesson = lessons.find((l) => progress.reviews[l.id]?.grade !== 'good') ?? lessons[0];
  const established = techIds.filter((id) => isEstablished(progress.reviews[id])).length;
  const studied = techIds.filter((id) => progress.reviews[id]).length;
  const englishIds = [...vocabulary.map((w) => w.id), ...phrases.map((p) => p.id)];
  const englishDue = englishIds.filter((id) => progress.reviews[id]?.due <= today);
  let hasRecovery = false;
  try {
    hasRecovery = !!localStorage.getItem(RECOVERY_KEY);
  } catch {}
  const saved = progress.bookmarks.length;
  const dateLabel = new Date().toLocaleDateString('ru-RU', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
  const viewLabel = nav.find((x) => x.id === view)!.label;
  const filteredQuestions = useMemo(
    () =>
      questions.filter(
        (q) =>
          (filter === 'all' ||
            (filter === 'saved' && progress.bookmarks.includes(q.id)) ||
            (filter === 'foundation' && q.level === 'foundation') ||
            (filter === 'middle' && q.level !== 'foundation') ||
            String(q.chapter) === filter) &&
          `${q.title} ${q.en} ${q.ru} ${q.mechanism}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [filter, query, progress.bookmarks],
  );
  const filteredWords = vocabulary.filter(
    (w) =>
      (filter === 'all' || filter === w.category) &&
      `${w.term} ${w.ru}`.toLowerCase().includes(query.toLowerCase()),
  );
  if (importBlocked)
    return (
      <main className="workspace-load-error" role="alert">
        <h1>Не удалось безопасно восстановить данные</h1>
        <p>{importBlocked}</p>
        <button className="button" onClick={exportProgress}>
          Скачать прежний прогресс из памяти
        </button>
        <button className="button secondary" onClick={() => window.location.reload()}>
          Перезагрузить приложение
        </button>
      </main>
    );
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">
        К содержимому
      </a>
      <aside className={menu ? 'sidebar open' : 'sidebar'}>
        <button
          className="brand"
          onClick={() => setView('today')}
          aria-label="DevOps Practice — Сегодня"
        >
          <img src="/icon.svg" alt="" />
          <span>
            DevOps
            <br />
            Practice
          </span>
        </button>
        <div className="sidebar-caption">ПРАКТИКА, КОТОРАЯ ОСТАЁТСЯ</div>
        <nav aria-label="Основная навигация">
          {nav.map((n) => (
            <button
              key={n.id}
              className={view === n.id ? 'nav-item active' : 'nav-item'}
              aria-label={n.label}
              aria-current={view === n.id ? 'page' : undefined}
              onClick={() => setView(n.id)}
            >
              <Icon name={n.icon} />
              <span className="nav-desktop-label">{n.label}</span>
              <span className="nav-mobile-label">
                {
                  {
                    today: 'Сегодня',
                    route: 'Путь',
                    practice: 'Задачи',
                    english: 'English',
                    interview: 'Раунды',
                    progress: 'Прогресс',
                  }[n.id]
                }
              </span>
              {n.id === 'english' && englishDue.length > 0 && (
                <span className="nav-count">{englishDue.length}</span>
              )}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <span className="small-badge">ОСНОВЫ → MIDDLE</span>
          <p>
            Понимай систему.
            <br />
            Объясняй своими словами.
          </p>
          <button
            className="text-button"
            onClick={() => {
              setView('practice');
              setPracticeTab('about');
            }}
          >
            Об этом проекте
          </button>
        </div>
      </aside>
      <main id="main" className="main">
        <header className="topbar">
          <button
            className="icon-button menu-button"
            onClick={() => setMenu(!menu)}
            aria-expanded={menu}
            aria-label="Меню"
          >
            <Icon name="menu" />
          </button>
          <div className="breadcrumb">
            DEVOPS / CLOUD ENGINEER <span>· {viewLabel}</span>
          </div>
          <div className="topbar-right">
            <span className="streak">
              <Icon name="flame" size={19} />
              {countWord(streak(progress), ['день', 'дня', 'дней'])}
            </span>
            <button
              className="avatar"
              aria-label="Настройки и прогресс"
              onClick={() => setView('progress')}
            >
              DP
            </button>
          </div>
        </header>
        {view === 'today' && (
          <>
            <div className="page-heading">
              <div>
                <p className="eyebrow">{dateLabel}</p>
                <h1 tabIndex={-1} ref={headingRef}>
                  Маленький шаг.
                  <br />
                  Сильный ответ.
                </h1>
                <p>От понимания основ — к уверенному разговору на интервью.</p>
              </div>
              <span className="edition-badge">
                <Icon name="spark" />
                Учимся объяснять
              </span>
            </div>
            <div className="dashboard-grid">
              <section className="hero">
                <div className="hero-content">
                  <Pill tone="purple">КУРС · 30 МОДУЛЕЙ · СВОЙ ТЕМП</Pill>
                  <h2>
                    {studied === 0 ? (
                      <>
                        Сначала понимание.
                        <br />
                        Потом сильный ответ.
                      </>
                    ) : (
                      <>
                        Продолжай с того,
                        <br />
                        что важно сегодня.
                      </>
                    )}
                  </h2>
                  <p>{nextLesson.title}. Четыре части: объяснение, разбор, практика и English.</p>
                  <div className="hero-steps">
                    <span>
                      <i>1</i>Вспомнить
                    </span>
                    <span>
                      <i>2</i>Объяснить
                    </span>
                    <span>
                      <i>3</i>Проверить
                    </span>
                  </div>
                  <button className="button hero-button" onClick={() => setLessonId(nextLesson.id)}>
                    {courseDone ? 'Продолжить курс' : 'Начать курс'}
                    <Icon name="play" size={17} />
                  </button>
                  <button
                    className="text-button quick-session-button"
                    onClick={() => start(nextIds)}
                  >
                    Короткая практика · {progress.goal * 5} минут
                  </button>
                </div>
                <img
                  className="mascot editorial-library-photo"
                  src="/photography/vertical-rhythm.webp"
                  alt="Чёрно-белая архитектурная фотография бетонного фасада. Jonathan Lim / Unsplash."
                  fetchPriority="high"
                />
                <div className="hero-orbit" />
              </section>
              <aside className="daily-panel">
                <div className="section-line">
                  <h3>Твой ритм</h3>
                  <Icon name="target" />
                </div>
                <div className="daily-number">
                  {Math.min(todayCount, progress.goal)}
                  <span> / {progress.goal}</span>
                </div>
                <p>задания на сегодня</p>
                <div className="progress-track">
                  <span
                    style={{ width: `${Math.min(100, (todayCount / progress.goal) * 100)}%` }}
                  />
                </div>
                <div className="week">
                  {Array.from({ length: 7 }, (_, i) => {
                    const key = shiftDay(today, i - 6),
                      date = new Date(key + 'T12:00:00');
                    return (
                      <div key={key}>
                        <span>{date.toLocaleDateString('ru-RU', { weekday: 'short' })}</span>
                        <i
                          className={
                            progress.activity[key] ? 'done' : key === today ? 'current' : ''
                          }
                        >
                          {progress.activity[key] ? (
                            <Icon name="check" size={15} />
                          ) : (
                            date.getDate()
                          )}
                        </i>
                      </div>
                    );
                  })}
                </div>
                <p className="daily-note">
                  {todayCount >= progress.goal
                    ? 'Цель на сегодня выполнена. Возвращайся к повторению в другой день.'
                    : 'Даже короткое занятие считается. Ошибаться здесь полезно.'}
                </p>
                <button className="text-button" onClick={() => setView('progress')}>
                  Настроить темп
                </button>
              </aside>
            </div>
            <section className="journey-preview">
              <div className="section-line">
                <div>
                  <p className="eyebrow">ТВОЙ МАРШРУТ</p>
                  <h2>Понимать, как всё связано</h2>
                </div>
                <button className="text-button" onClick={() => setView('route')}>
                  Все темы
                </button>
              </div>
              <div className="checkpoint-row">
                {[
                  { n: 101, title: 'Linux', icon: 'terminal', caption: 'Процессы и система' },
                  { n: 102, title: 'Сети', icon: 'network', caption: 'Путь запроса' },
                  { n: 104, title: 'AWS', icon: 'cloud', caption: 'Ресурсы и доступ' },
                  { n: 8, title: 'Kubernetes', icon: 'box', caption: 'Состояние и трафик' },
                ].map((x, i) => {
                  const ch = chapters.find((c) => c.number === x.n)!;
                  const active = ch.questionIds.some((id) => progress.reviews[id]);
                  return (
                    <button
                      className={'checkpoint ' + (active ? 'visited' : '')}
                      key={x.n}
                      onClick={() => start(ch.questionIds)}
                    >
                      <span className={'checkpoint-node node-' + i}>
                        <Icon name={x.icon} size={28} />
                      </span>
                      <strong>{x.title}</strong>
                      <small>{x.caption}</small>
                    </button>
                  );
                })}
              </div>
            </section>
            <div className="quick-links">
              <button onClick={() => start(due.slice(0, progress.goal))}>
                <span className="quick-icon purple">
                  <Icon name="repeat" />
                </span>
                <span>
                  <strong>Повторить сегодня</strong>
                  <small>
                    {due.length
                      ? countWord(due.length, ['вопрос', 'вопроса', 'вопросов'])
                      : 'Пока нет повторений'}
                  </small>
                </span>
              </button>
              <button
                onClick={() => {
                  setView('progress');
                }}
              >
                <span className="quick-icon coral">
                  <Icon name="target" />
                </span>
                <span>
                  <strong>Мои пробелы</strong>
                  <small>
                    {Object.values(progress.reviews).filter((r) => r.grade === 'again').length} тем
                    для возвращения
                  </small>
                </span>
              </button>
              <button
                onClick={() => {
                  setView('english');
                }}
              >
                <span className="quick-icon mint">
                  <Icon name="language" />
                </span>
                <span>
                  <strong>Английский каждый день</strong>
                  <small>
                    {vocabulary.length} слов · {phrases.length} фраз
                  </small>
                </span>
              </button>
            </div>
            <div className="bottom-note">
              <Icon name="book" size={18} />
              {questions.length} вопросов · {cases.length} кейсов · {mocks.length} интервью. Не
              просто читать — пробовать.
            </div>
          </>
        )}
        {view === 'route' && (
          <>
            <PageTitle
              eyebrow="ПОЛНЫЙ МАРШРУТ · С НУЛЯ ДО ЗАДАЧ MIDDLE"
              title="Твой курс"
              subtitle="30 модулей с объяснениями, практикой, английским и проверкой понимания. Проходи по порядку или проверяй знакомые темы без подсказок."
            />
            <CourseRoute progress={progress} onOpen={setLessonId} />
          </>
        )}
        {view === 'practice' && (
          <>
            <PageTitle
              eyebrow="ПОНИМАНИЕ ПРОВЕРЯЕТСЯ ДЕЙСТВИЕМ"
              title="Практика"
              subtitle="Вопросы, сценарии неполадок и разбор конфигурации."
            />
            <div className="bank-update">
              <div>
                <strong>Knowledge interview: шесть новых разборов</strong>
                <p>
                  Linux, Terraform, AWS и Kubernetes. Перевод, уточняющие вопросы и проверенные
                  источники.
                </p>
              </div>
              <button
                className="button secondary"
                onClick={() => {
                  setPracticeTab('questions');
                  setFilter('14');
                  setQuery('');
                }}
              >
                Открыть разборы
              </button>
            </div>
            <Tabs
              tabs={[
                ['questions', 'Вопросы'],
                ['cases', 'Кейсы'],
                ['code', 'Конфигурация'],
                ['about', 'Источники'],
              ]}
              value={practiceTab}
              onChange={setPracticeTab}
            />
            {practiceTab === 'questions' && (
              <>
                <Search value={query} onChange={setQuery} label="Поиск по вопросам" />
                <div className="filter-row">
                  <button
                    className={filter === 'all' ? 'chip active' : 'chip'}
                    onClick={() => setFilter('all')}
                  >
                    Все {questions.length}
                  </button>
                  <button
                    className={filter === 'foundation' ? 'chip active' : 'chip'}
                    onClick={() => setFilter('foundation')}
                  >
                    С основ
                  </button>
                  <button
                    className={filter === 'middle' ? 'chip active' : 'chip'}
                    onClick={() => setFilter('middle')}
                  >
                    Middle
                  </button>
                  <button
                    className={filter === 'saved' ? 'chip active' : 'chip'}
                    onClick={() => setFilter('saved')}
                  >
                    Закладки {saved}
                  </button>
                  <select
                    aria-label="Выбрать тему"
                    value={
                      ['all', 'foundation', 'middle', 'saved'].includes(filter) ? 'all' : filter
                    }
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="all">Выбрать тему</option>
                    {chapters.map((c) => (
                      <option value={c.number} key={c.number}>
                        {c.title}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="result-count">Найдено: {filteredQuestions.length}</p>
                <div className="question-list">
                  {filteredQuestions.map((q) => (
                    <article key={q.id}>
                      <button className="question-open" onClick={() => start([q.id])}>
                        <div>
                          <Pill tone={q.level === 'foundation' ? 'lime' : 'purple'}>
                            {q.level === 'foundation' ? 'Основа' : q.level || 'Middle'}
                          </Pill>
                          <span className="item-id">{q.id}</span>
                        </div>
                        <h3>{q.title}</h3>
                        <p lang="en">{q.en}</p>
                        <small>{chapterFor(q.id)?.title}</small>
                      </button>
                      <button
                        className={
                          'bookmark icon-button ' +
                          (progress.bookmarks.includes(q.id) ? 'saved' : '')
                        }
                        aria-label={
                          progress.bookmarks.includes(q.id)
                            ? 'Убрать закладку'
                            : 'Добавить закладку'
                        }
                        aria-pressed={progress.bookmarks.includes(q.id)}
                        onClick={() => bookmark(q.id)}
                      >
                        <Icon name="bookmark" size={20} />
                      </button>
                    </article>
                  ))}
                </div>
                {!filteredQuestions.length && (
                  <Empty
                    title="Пока ничего не найдено"
                    text="Попробуй другое слово или убери фильтр."
                  />
                )}
              </>
            )}
            {practiceTab === 'cases' && (
              <div className="card-grid">
                {cases.map((c, i) => (
                  <article className="content-card" key={c.id}>
                    <div className="section-line">
                      <span className="card-icon">
                        <Icon name={i % 2 ? 'network' : 'terminal'} size={24} />
                      </span>
                      <Pill>{c.id} · учебный кейс</Pill>
                    </div>
                    <h3>{c.title}</h3>
                    <p>{c.context}</p>
                    <button className="button secondary" onClick={() => setCaseId(c.id)}>
                      Разобрать ситуацию
                    </button>
                  </article>
                ))}
              </div>
            )}
            {practiceTab === 'code' && (
              <div className="card-grid">
                {practices.map((p, i) => (
                  <article className="content-card" key={p.title}>
                    <span className="card-icon">
                      <Icon name="code" size={24} />
                    </span>
                    <h3>{p.title}</h3>
                    <p>{p.intro}</p>
                    <button className="button secondary" onClick={() => setCode(i)}>
                      Открыть конфигурацию
                    </button>
                  </article>
                ))}
              </div>
            )}
            {practiceTab === 'about' && (
              <>
                <section className="content-card">
                  <h3>Дополнительные банки вопросов</h3>
                  <p>
                    Оригинальные PDF хранятся отдельно от проверенных учебных карточек. Каталог
                    первого банка содержит 529 вопросов; это не 529 проверенных ответов нашего
                    курса.
                  </p>
                  <ul>
                    <li>
                      <a
                        href="https://github.com/ankujuniyal/devops-interview-question-bank/blob/main/pdf/DevOps_Interview_Question_Bank.pdf"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Priyanka Gupta — полный PDF, CC BY 4.0
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://github.com/ankujuniyal/devops-interview-question-bank/tree/main/pdf/by-topic"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Отдельные PDF по темам
                      </a>
                    </li>
                    <li>
                      <a
                        href="https://github.com/NotHarshhaa/DevOps-Interview-Questions/tree/master/docs"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Коллекция NotHarshhaa — дополнительные материалы; лицензии отдельных файлов
                        не подтверждены
                      </a>
                    </li>
                  </ul>
                </section>
                <About />
              </>
            )}
          </>
        )}
        {view === 'english' && (
          <>
            <PageTitle
              eyebrow="ENGLISH ДЛЯ РЕАЛЬНОГО РАЗГОВОРА"
              title="Слова становятся ответами"
              subtitle="Сначала вспомни значение, затем составь своё предложение. Простые фразы звучат естественно."
            />
            <section className="english-banner">
              <div>
                <Pill tone="purple">ТВОЯ КОРОТКАЯ ПРАКТИКА</Pill>
                <h2>
                  Пять карточек.
                  <br />
                  Пять своих предложений.
                </h2>
                <p>
                  {englishDue.length
                    ? `${englishDue.length} карточек пора повторить.`
                    : 'Начни со слов, которые нужны каждый день.'}
                </p>
                <button
                  className="button"
                  onClick={() => start(selectSession(englishIds, progress, 5))}
                >
                  Тренировать английский
                </button>
              </div>
              <div className="speech-bubble" lang="en">
                “Let me walk
                <br />
                you through it.”<span>Покажу по шагам.</span>
                <Speak text="Let me walk you through it." />
              </div>
            </section>
            <Tabs
              tabs={[
                ['words', `Слова · ${vocabulary.length}`],
                ['phrases', `Фразы · ${phrases.length}`],
                ['grammar', 'Построение ответа'],
                ['strategy', 'Как тренироваться'],
              ]}
              value={englishTab}
              onChange={(v) => {
                setEnglishTab(v);
                setFilter('all');
                setQuery('');
              }}
            />
            {englishTab === 'words' && (
              <>
                <Search label="Найти слово или перевод" value={query} onChange={setQuery} />
                <div className="filter-row">
                  {['all', ...new Set(vocabulary.map((w) => w.category))].map((cat) => (
                    <button
                      className={filter === cat ? 'chip active' : 'chip'}
                      key={cat}
                      onClick={() => setFilter(cat)}
                    >
                      {cat === 'all' ? 'Все слова' : cat}
                    </button>
                  ))}
                </div>
                <div className="word-grid">
                  {filteredWords.map((w) => (
                    <article className="word-card" key={w.id}>
                      <div className="section-line">
                        <button onClick={() => start([w.id])} className="word-link" lang="en">
                          {w.term}
                        </button>
                        <Speak text={w.term} label="Слушать" />
                      </div>
                      <p>{w.ru}</p>
                      <small>{w.category}</small>
                      <button className="text-button" onClick={() => start([w.id])}>
                        Вспомнить и применить
                      </button>
                    </article>
                  ))}
                </div>
                {!filteredWords.length && (
                  <Empty title="Слово не найдено" text="Попробуй поиск на другом языке." />
                )}
              </>
            )}
            {englishTab === 'phrases' && (
              <div className="phrase-list">
                {phrases.map((p) => (
                  <article key={p.id}>
                    <div>
                      <h3 lang="en">{p.en}</h3>
                      <p>{p.ru}</p>
                      <small>{p.when}</small>
                    </div>
                    <button className="button secondary small" onClick={() => start([p.id])}>
                      Практиковать
                    </button>
                  </article>
                ))}
              </div>
            )}
            {englishTab === 'grammar' && <Grammar />}
            {englishTab === 'strategy' && (
              <div className="prose">
                <h2>Смысл → короткое предложение → уточнение</h2>
                <p>
                  Объясни механизм по-русски. Затем выбери одну главную мысль и скажи её на
                  английском. Не нужно сначала переводить длинный русский абзац целиком.
                </p>
                <ol>
                  <li>
                    Прямой ответ:{' '}
                    <span lang="en">The image is built, but it is not deployed yet.</span>
                  </li>
                  <li>
                    Причина: <span lang="en">The environment still selects the old version.</span>
                  </li>
                  <li>
                    Проверка:{' '}
                    <span lang="en">I would compare the configured and running digests.</span>
                  </li>
                </ol>
                <h3>Уровень B1 — достаточная отправная точка</h3>
                <p>
                  Используй короткие предложения, уточняй вопрос и называй факты. Ошибку в
                  грамматике и ошибку в технической логике разбирай отдельно.
                </p>
                <h3>Говори о своём опыте точно</h3>
                <p lang="en">
                  “In my training project, I…” · “I practiced…” · “I haven’t done this in production
                  yet, but…”
                </p>
                <p>
                  Примеры в книге и приложении не становятся твоим опытом. Подставляй только
                  подтверждённые действия.
                </p>
                <h3>Как работают звук и запись</h3>
                <p>
                  Слова читает голос браузера. Запись своего ответа можно прослушать внутри
                  упражнения; она хранится в памяти вкладки. Автоматической проверки произношения и
                  распознавания речи в этой версии нет.
                </p>
              </div>
            )}
          </>
        )}
        {view === 'interview' && (
          <>
            <PageTitle
              eyebrow="ПОДГОТОВЬСЯ К СЛЕДУЮЩЕМУ УТОЧНЕНИЮ"
              title="Комната интервью"
              subtitle="От короткого знакомства до диагностики и архитектуры. Отвечай по-английски в своём темпе."
            />
            <div className="interview-intro">
              <Icon name="mic" size={32} />
              <div>
                <h3>Сначала твой ответ. Разбор — после.</h3>
                <p>
                  Сценарии подготовлены заранее. Таймер помогает почувствовать длительность ответа;
                  он не ограничивает доступ и не ставит оценку.
                </p>
              </div>
            </div>
            <div className="card-grid">
              {mocks.map((m, i) => (
                <article className="content-card interview-card" key={m.id}>
                  <div className="section-line">
                    <Pill tone="purple">Раунд {i + 1}</Pill>
                    <span className="muted">{m.duration}</span>
                  </div>
                  <h3>{m.title}</h3>
                  <p>{m.goal}</p>
                  <small>
                    {m.questions.length} вопросов + {m.followups.length} уточнения
                  </small>
                  <button className="button" onClick={() => setMockId(m.id)}>
                    Начать интервью
                  </button>
                </article>
              ))}
            </div>
          </>
        )}
        {view === 'progress' && (
          <>
            <PageTitle
              eyebrow="ЧЕСТНАЯ КАРТА ПРАКТИКИ"
              title="Твой прогресс"
              subtitle="Здесь видны попытки, повторения и твоя самооценка. Это не прогноз трудоустройства."
            />
            <div className="stat-grid">
              <Stat value={`${courseDone}/30`} label="Модулей отмечено" icon="book" />
              <Stat
                value={`${studied}/${questions.length}`}
                label="Вопросов попробовано"
                icon="check"
              />
              <Stat
                value={String(englishIds.filter((id) => progress.reviews[id]).length)}
                label="Слов и фраз в работе"
                icon="language"
              />
              <Stat value={String(streak(progress))} label="Дней подряд" icon="flame" />
            </div>
            <div className="progress-columns">
              <section className="panel">
                <h2>Что вернуть в практику</h2>
                <p className="muted">Карточки, в которых было трудно, и наступившие повторения.</p>
                {allIds
                  .filter(
                    (id) =>
                      progress.reviews[id] &&
                      (progress.reviews[id].grade === 'again' || progress.reviews[id].due <= today),
                  )
                  .slice(0, 20)
                  .map((id) => (
                    <button className="review-row" key={id} onClick={() => open(id)}>
                      <span>
                        <small>{itemType(id)}</small>
                        <strong>{itemTitle(id)}</strong>
                      </span>
                      <Pill>
                        {progress.reviews[id].grade === 'again' ? 'Разобрать' : 'Повторить'}
                      </Pill>
                    </button>
                  ))}
                {!allIds.some(
                  (id) =>
                    progress.reviews[id] &&
                    (progress.reviews[id].grade === 'again' || progress.reviews[id].due <= today),
                ) && (
                  <Empty
                    title="Список пока пуст"
                    text="Он появится после первых попыток и при наступлении срока повторения."
                  />
                )}
              </section>
              <section className="panel">
                <h2>Техника и английский</h2>
                <p className="muted">Закреплено по самооценке: {established} вопросов.</p>
                <RatingSummary progress={progress} />
                <p className="muted">
                  Оценки выставляешь ты. «Закреплено» появляется после трёх самостоятельных ответов
                  в разные дни. Позже проверяй навык на новом кейсе.
                </p>
                <h3>Ритм занятий</h3>
                <label className="field-label" htmlFor="goal">
                  Заданий в коротком занятии
                </label>
                <select
                  id="goal"
                  value={progress.goal}
                  onChange={(e) => setProgress((p) => ({ ...p, goal: Number(e.target.value) }))}
                >
                  <option value={3}>3 задания · около 15 минут</option>
                  <option value={5}>5 заданий · около 25 минут</option>
                  <option value={8}>8 заданий · около 40 минут</option>
                </select>
              </section>
            </div>
            <section className="panel backup-panel">
              <div>
                <h2>Прогресс остаётся с тобой</h2>
                <p>
                  Хранится в этом браузере, отдельно на каждом устройстве. Для переноса и резервной
                  копии скачай JSON. Очистка данных сайта удалит локальные записи.
                </p>
              </div>
              <div className="backup-actions">
                {canUndoImport && (
                  <button className="button secondary" onClick={undoImport}>
                    Отменить последний импорт
                  </button>
                )}
                {hasRecovery && (
                  <button className="button secondary" onClick={downloadRecovery}>
                    Исходная запись
                  </button>
                )}
                <button className="button secondary" onClick={exportProgress}>
                  <Icon name="download" size={18} />
                  Экспорт
                </button>
                <button className="button secondary" onClick={() => importRef.current?.click()}>
                  <Icon name="upload" size={18} />
                  Импорт
                </button>
                <input
                  ref={importRef}
                  type="file"
                  accept=".json,application/json"
                  hidden
                  onChange={(e) => void importProgress(e.target.files?.[0])}
                />
              </div>
            </section>
            <details className="prose">
              <summary>Как устроено повторение</summary>
              <p>
                Самостоятельные ответы в разные дни продвигают карточку по интервалам 1, 3, 7, 14 и
                30 дней. Ответ с опорой возвращается завтра, ошибка — сегодня. Это простой
                прозрачный алгоритм, не обученная модель памяти. Повторные нажатия в один день не
                увеличивают число закреплённых тем.
              </p>
            </details>
          </>
        )}
        <footer className="footer">
          <span>DevOps Practice · библиотека практики</span>
          <span>Основы → Middle · русский + English B1–B2</span>
        </footer>
      </main>
      {notice && (
        <div className="toast" role="status">
          <Icon name="info" />
          <span>{notice}</span>
          <button
            className="icon-button"
            aria-label="Закрыть сообщение"
            onClick={() => setNotice('')}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      )}
      {lessonId && (
        <Modal title="Курс · от понимания к действию" onClose={() => setLessonId(null)} wide>
          <CourseLesson
            id={lessonId}
            progress={progress}
            onDraft={(text) => draft(lessonId, text)}
            onStep={(step) =>
              setProgress((p) => ({
                ...p,
                lessonSteps: {
                  ...p.lessonSteps,
                  [lessonId]: [...new Set([...(p.lessonSteps[lessonId] ?? []), step])].sort(),
                },
              }))
            }
            onRate={(grade) => {
              saveRate(lessonId, grade);
              setLessonId(null);
              setNotice('Отметка модуля сохранена. Проверь навык на отдельном вопросе или кейсе.');
            }}
            onQuestions={start}
            onWord={(id) => start([id])}
          />
        </Modal>
      )}
      {session && (
        <Modal title="Практика · отвечай своими словами" onClose={() => setSession(null)}>
          <Session
            ids={session}
            progress={progress}
            onDraft={draft}
            onRate={saveRate}
            onFinish={() => {
              setSession(null);
            }}
          />
        </Modal>
      )}
      {caseId && (
        <Modal title="Диагностика по наблюдениям" onClose={() => setCaseId(null)}>
          <CaseExercise
            id={caseId}
            draft={progress.drafts[caseId] ?? ''}
            onDraft={(text) => draft(caseId, text)}
            onRate={(grade) => {
              saveRate(caseId, grade);
              setCaseId(null);
              setNotice('Кейс сохранён в истории практики.');
            }}
          />
        </Modal>
      )}
      {code !== null && (
        <Modal title="Чтение кода и конфигурации" onClose={() => setCode(null)} wide>
          <CodeExercise index={code} />
        </Modal>
      )}
      {mockId && (
        <Modal title="Тренировочное интервью" onClose={() => setMockId(null)}>
          <MockInterview
            id={mockId}
            onDraft={(text) => draft(mockId, text)}
            onRate={(grade, scores) => {
              saveRate(mockId, grade, scores);
              setMockId(null);
              setNotice('Самооценка интервью сохранена.');
            }}
          />
        </Modal>
      )}
    </div>
  );
}
function PageTitle({
  eyebrow,
  title,
  subtitle,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="page-heading">
      <div>
        <p className="eyebrow">{eyebrow}</p>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </div>
  );
}
function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: string[][];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="tabs" aria-label="Разделы">
      {tabs.map(([id, label]) => (
        <button
          key={id}
          className={value === id ? 'active' : ''}
          aria-pressed={value === id}
          onClick={() => onChange(id)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
function Search({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (text: string) => void;
  label: string;
}) {
  return (
    <label className="search">
      <Icon name="search" size={21} />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
function Stat({ value, label, icon }: { value: string; label: string; icon: string }) {
  return (
    <div className="stat">
      <span className="card-icon">
        <Icon name={icon} />
      </span>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
function RatingSummary({ progress }: { progress: Progress }) {
  const last = Object.values(
    Object.fromEntries(
      progress.attempts.filter((a) => byId[a.id] || a.id.startsWith('M')).map((a) => [a.id, a]),
    ),
  );
  return (
    <>
      {[
        ['technical', 'Техническое понимание'],
        ['english', 'Ответ на английском'],
      ].map(([key, label]) => {
        const values = last
          .map((a) => (key === 'technical' ? a.technical : a.english))
          .filter((v): v is number => v !== undefined);
        const average = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;
        return (
          <div className="rating-summary" key={key}>
            <div className="section-line">
              <span>{label}</span>
              <strong>{values.length ? `${average.toFixed(1)} / 2` : 'Пока нет оценок'}</strong>
            </div>
            <div className="progress-track">
              <span style={{ width: `${(average / 2) * 100}%` }} />
            </div>
          </div>
        );
      })}
    </>
  );
}
function About() {
  return (
    <div className="prose">
      <h2>Инструмент для осмысленной практики</h2>
      <p>
        DevOps Practice соединяет основу, вопросы Middle, английский и диагностику. Материалы
        происходят из редакции 3.0 книги «Как пройти DevOps-интервью»; базовые карточки и словарь
        добавлены для постепенного обучения.
      </p>
      <p>
        Нет автоматической оценки свободного ответа, cloud terminal и синхронизации аккаунтов.
        Запись работает средствами браузера; текстовые черновики и результаты сохраняются локально.
        Показатели навыков основаны на самооценке.
      </p>
      <h3>Методика</h3>
      <p>
        Сначала попытка вспомнить, затем объяснение и обратная связь. Повторение распределено во
        времени. Новое условие в кейсе помогает проверить применение понятия.
      </p>
      <ul>
        <li>
          <a href="https://learninglab.psych.purdue.edu/projects/" target="_blank" rel="noreferrer">
            Purdue: Retrieval-based learning
          </a>
        </li>
        <li>
          <a
            href="https://www.aft.org/sites/default/files/dunlosky_0.pdf"
            target="_blank"
            rel="noreferrer"
          >
            Dunlosky: Study strategies
          </a>
        </li>
        <li>
          <a href="https://pubmed.ncbi.nlm.nih.gov/29733621/" target="_blank" rel="noreferrer">
            Pan & Rickard: transfer of test-enhanced learning
          </a>
        </li>
      </ul>
      <h3>Технические источники</h3>
      <p>
        Документация меняется. Перед выполнением команд сверяй версии, аккаунт и context. Сценарии
        учебные; они не описывают опыт читателя. Для коммерческой публикации остаются независимая
        рецензия и проверка происхождения материалов.
      </p>
      <div className="source-list">
        {Object.entries(sources).map(([id, s]) => (
          <a href={s.url} target="_blank" rel="noreferrer" key={id}>
            <span>{id}</span>
            {s.title}
          </a>
        ))}
      </div>
    </div>
  );
}
