import { ErrorExplanation } from '../learning/ErrorExplanation';
import { useLearningText } from '../learning/screen-locale';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n';
import lessonsRU from '../curriculum/lesson-index.json';
import lessonsEN from '../curriculum/lesson-index.en.json';
import { getFigures } from '../learning/content-locale';
type CourseLesson = (typeof import('./content.json'))[number];
const chapterLoaders = import.meta.glob<CourseLesson[]>('./chapters/*.json', { import: 'default' });
const englishLoaders = import.meta.glob<CourseLesson[]>('./chapters-en/*.json', {
  import: 'default',
});
import { WEEK_KEY, newWeek, parseWeek, passed, gradeDay, emptyDay, lessonId } from './model';
import type { WeekState, DayWork, WeekSection } from './model';
import { dayKey } from '../core';
import { enterCourse } from './entry';
import type { CourseEntry } from './entry';
import { Action, downloadFile } from '../atlas/ui';
import { Speak, Recorder } from '../ui';
import { Mechanism, WeekDiagram } from './Mechanism';
import './week.css';
import { LessonPhoto } from '../learning/LessonPhoto';
import blueprint from '../../docs/curriculum/90-day-blueprint.json';
import scenarios from '../curriculum/scenarios.json';
import { CaseLab } from '../curriculum/CaseLab';
import { IndependentPractice } from '../curriculum/IndependentPractice';
import { checkScenario } from '../curriculum/case-core';
import type { Scenario } from '../curriculum/case-core';

const stageGuide: Record<WeekSection, { action: string; result: string }> = {
  read: {
    action: 'Прочитай объяснение и разберись в схеме.',
    result: 'Объясни главную мысль без подсказки.',
  },
  practice: {
    action: 'Сформулируй гипотезу, затем выполни задание.',
    result: 'Сохрани наблюдение и способ проверки.',
  },
  check: {
    action: 'Сначала ответь сам, затем проверь результат.',
    result: 'Разбери причину каждой ошибки.',
  },
  english: {
    action: 'Расскажи о решении простыми английскими фразами.',
    result: 'Отдели свои действия от гипотетического примера.',
  },
  review: {
    action: 'Вернись к трудным вопросам после перерыва.',
    result: 'Проверь, что можешь вспомнить самостоятельно.',
  },
};
const steps: { id: WeekSection; title: string }[] = [
  { id: 'read', title: 'Понять' },
  { id: 'practice', title: 'Сделать' },
  { id: 'check', title: 'Проверить' },
  { id: 'english', title: 'Объяснить' },
  { id: 'review', title: 'Повторить' },
];
function loadWeek(): { state: WeekState; warning: string } {
  try {
    const raw = localStorage.getItem(WEEK_KEY);
    if (!raw) return { state: newWeek(), warning: '' };
    try {
      return { state: parseWeek(raw), warning: '' };
    } catch {
      localStorage.setItem(WEEK_KEY + '.recovery', raw);
      return {
        state: newWeek(),
        warning:
          'Прежняя запись курса повреждена. Её копия сохранена отдельно; можно восстановить результат из JSON.',
      };
    }
  } catch {
    return {
      state: newWeek(),
      warning: 'Локальное сохранение недоступно. Скачивай результат перед закрытием вкладки.',
    };
  }
}
export function Week({
  onBack,
  entry,
  onOpenReview,
}: {
  onBack: () => void;
  entry?: CourseEntry;
  onOpenReview?: (day: number, words: string[]) => void;
}) {
  const tr = useLearningText();
  const { locale, t } = useLocale();
  const lessons = locale === 'en' ? lessonsEN : lessonsRU;
  const figures = getFigures(locale);
  const displaySteps = steps.map((step) => ({ ...step, title: t(`course.${step.id}`) }));
  const [initial] = useState(loadWeek);
  const [state, setState] = useState(() =>
    entry ? enterCourse(initial.state, entry) : initial.state,
  );
  useEffect(() => {
    if (entry) setState((s) => enterCourse(s, entry));
  }, [entry]);
  const [notice, setNotice] = useState(initial.warning);
  const [saved, setSaved] = useState(false);
  const [showExample, setShowExample] = useState(false);
  const [pending, setPending] = useState<WeekState | null>(null);
  const [previous, setPrevious] = useState<WeekState | null>(null);
  const input = useRef<HTMLInputElement>(null),
    dialog = useRef<HTMLDialogElement>(null),
    title = useRef<HTMLHeadingElement>(null);
  const [loaded, setLoaded] = useState<CourseLesson[]>([]);
  const [loadError, setLoadError] = useState('');
  const [retryLoad, setRetryLoad] = useState(0);
  const [translatedDays, setTranslatedDays] = useState<number[]>([]);
  const chapterCache = useRef(new Map<string, { lessons: CourseLesson[]; translated: number[] }>());
  const phase = blueprint.phases.find((p) => p.startDay <= state.day && p.endDay >= state.day)!;
  const lesson = loaded.find((l) => l.day === state.day);
  const lessonLocale = translatedDays.includes(state.day) ? 'en' : 'ru';
  const work = state.days[state.day - 1];
  useEffect(() => {
    let active = true;
    setLoadError('');
    const cacheKey = `${locale}:${phase.id}`;
    const cached = chapterCache.current.get(cacheKey);
    if (cached) {
      setLoaded(cached.lessons);
      setTranslatedDays(cached.translated);
      return;
    }
    setLoaded([]);
    setTranslatedDays([]);
    const englishLoader =
      locale === 'en' ? englishLoaders[`./chapters-en/${phase.id}.json`] : undefined;
    Promise.all([
      chapterLoaders[`./chapters/${phase.id}.json`](),
      englishLoader ? englishLoader() : Promise.resolve([] as CourseLesson[]),
    ])
      .then(([russian, english]) => {
        const translations = new Map(english.map((item) => [item.day, item]));
        const data = {
          lessons: russian.map((item) => translations.get(item.day) ?? item),
          translated: english.map((item) => item.day),
        };
        chapterCache.current.set(cacheKey, data);
        if (active) {
          setLoaded(data.lessons);
          setTranslatedDays(data.translated);
        }
      })
      .catch(() => {
        if (active)
          setLoadError(
            locale === 'en'
              ? 'Could not open this chapter. Check the local server and try again.'
              : tr('Не удалось открыть раздел. Проверь локальный сервер и повтори.'),
          );
      });
    return () => {
      active = false;
    };
  }, [locale, phase.id, retryLoad]);
  const correct = lessons[state.day - 1].answers,
    ok = passed(work, correct);
  const due = lessons.filter((l) => state.progress.reviews[lessonId(l.day)]?.due <= dayKey());
  const review = state.progress.reviews[lessonId(state.day)];
  useEffect(() => {
    try {
      localStorage.setItem(WEEK_KEY, JSON.stringify(state));
      setSaved(true);
    } catch {
      setSaved(false);
      setNotice(tr('Не удалось сохранить. Скачай результат курса.'));
    }
  }, [state]);
  useEffect(() => {
    setShowExample(false);
    title.current?.focus({ preventScroll: true });
    title.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
  }, [lesson?.day, state.section]);
  useEffect(() => {
    if (pending) dialog.current?.showModal();
    else dialog.current?.close();
  }, [pending]);
  function update(fn: (d: DayWork) => DayWork) {
    setState((s) => ({ ...s, days: s.days.map((d, i) => (i === s.day - 1 ? fn(d) : d)) }));
  }
  function go(day: number, section: WeekSection = 'read') {
    if (day !== state.day) setNotice('');
    setState((s) => ({ ...s, day, section }));
  }
  function check() {
    const all = work.answers.every((a, i) => a === correct[i]);
    setState((s) => {
      const n = {
        ...s,
        days: s.days.map((d, i) =>
          i === s.day - 1
            ? { ...d, checked: true, checkedOn: dayKey(), helped: d.helped || !all }
            : d,
        ),
      };
      return all ? n : gradeDay(n, correct, 'again');
    });
    setNotice(
      all
        ? tr('Все пять ответов верны. Практику и объяснение оцениваем отдельно.')
        : tr(
            'Есть ошибки: прочитай разбор, исправь ответы и проверь снова. Тема добавлена к повторению сегодня.',
          ),
    );
  }
  async function importResult(file: File) {
    try {
      if (file.size > 5000000) throw new Error(tr('Файл больше 5 МБ.'));
      setPending(parseWeek(await file.text()));
    } catch (e) {
      setNotice(tr('Импорт отменён: {0}', (e as Error).message));
    }
  }
  function restore() {
    if (!pending) return;
    try {
      localStorage.setItem(WEEK_KEY + '.before-import', JSON.stringify(state));
      setPrevious(state);
      setState(pending);
      setPending(null);
      setNotice(tr('Результат курса восстановлен. Доступна отмена.'));
    } catch {
      setNotice(tr('Браузер не позволил сохранить прежнюю попытку. Замена отменена.'));
      setPending(null);
    }
  }
  if (!lesson)
    return (
      <div className="week-course">
        <p role="status">{loadError || tr('Открываем раздел курса…')}</p>
        {loadError && (
          <button onClick={() => setRetryLoad((x) => x + 1)}>{tr('Повторить загрузку')}</button>
        )}
        <button onClick={onBack}>{tr('На главную')}</button>
      </div>
    );
  const scenario = scenarios.find((x) => x.day === state.day) as Scenario | undefined;
  const casePass =
    !scenario ||
    checkScenario(
      scenario,
      state.progress.drafts[lessonId(state.day)] || JSON.stringify(scenario.initial),
    ).every((x) => x.pass);
  const figureKeys: Record<number, string> = {
    1: '01_three_results',
    8: '02_resources',
    11: '04_request_path',
    36: '08_identities',
    42: '18_upload',
    47: '07_images',
    55: '06_terraform',
    69: '13_promotion',
    72: '12_gitops',
    73: '09_cluster',
    75: '10_selection',
    76: '10_probes',
    78: '14_pending',
    80: '14_503',
    81: '17_scaling',
    85: '11_observability',
    87: '16_restore',
  };
  const figure = figures.find((f) => f.key === figureKeys[state.day]);
  const completed = state.days.filter(
    (d, i) => passed(d, lessons[i].answers) && d.practice && d.english.trim().length >= 40,
  ).length;
  return (
    <div className="week-course">
      <h1 className="atlas-sr-only">{tr('DevOps: полный учебный маршрут из 90 занятий')}</h1>
      <div className="week-toolbar">
        <button className="atlas-inline-link" onClick={onBack}>
          {tr('← На главную')}
        </button>
        <span>{saved ? tr('Сохранено в этом браузере') : tr('Сохранение недоступно')}</span>
      </div>
      <header className="week-heading">
        <span className="atlas-eyebrow">{tr('DEVOPS PRACTICE / УЧЕБНЫЙ МАРШРУТ')}</span>
        <h2>{tr('Практика понимания.')}</h2>
        <p>{tr('90 занятий: объяснение, практика и английский. Проходи в своём темпе.')}</p>
      </header>
      <div className="week-overview">
        <strong>
          {completed} / {lessons.length}
        </strong>
        <span>
          {tr('Маршрутов пройдено: тест + заявленная практика + свой английский ответ.')}
          <br />
          {tr('Это учебный прогресс, а не независимая оценка навыка.')}
        </span>
        <button onClick={() => go(due[0]?.day ?? state.day, 'review')}>
          {tr('Повторить сейчас ·') + ' '}
          {due.length}
        </button>
      </div>
      <details className="editorial-course-index">
        <summary>{tr('Содержание курса · выбрать занятие')}</summary>
        <label className="week-block-select">
          {tr('Раздел курса')}
          <select
            aria-label={tr('Раздел курса')}
            value={
              blueprint.phases.find((p) => p.startDay <= state.day && p.endDay >= state.day)?.id
            }
            onChange={(e) => {
              const phase = blueprint.phases.find((p) => p.id === e.target.value);
              if (phase) go(phase.startDay);
            }}
          >
            {blueprint.phases.map((p, i) => (
              <option key={p.id} value={p.id}>
                {String(i + 1).padStart(2, '0')} · {tr(p.title)}
                {' ' + tr('· дни') + ' '}
                {p.startDay}–{p.endDay}
              </option>
            ))}
          </select>
        </label>
        <nav className="week-days" aria-label={tr('Занятия текущего блока')}>
          {lessons
            .filter((l) => {
              const phase = blueprint.phases.find(
                (p) => p.startDay <= state.day && p.endDay >= state.day,
              );
              return phase && l.day >= phase.startDay && l.day <= phase.endDay;
            })
            .map((l) => (
              <button
                key={l.day}
                aria-current={state.day === l.day ? 'page' : undefined}
                onClick={() => go(l.day)}
              >
                <span>
                  {tr('ДЕНЬ') + ' '}
                  {String(l.day).padStart(2, '0')}
                </span>
                <strong>{l.title}</strong>
                <small>
                  {passed(state.days[l.day - 1], l.answers)
                    ? tr('Тест пройден')
                    : tr('Начать / продолжить')}
                </small>
              </button>
            ))}
        </nav>
      </details>
      {notice && (
        <div role="status" className="atlas-notice">
          <span>{tr(notice)}</span>
          {previous && (
            <button
              onClick={() => {
                setState(previous);
                setPrevious(null);
                setNotice(tr('Прежний результат возвращён.'));
              }}
            >
              {tr('Отменить импорт')}
            </button>
          )}
          <button aria-label={tr('Закрыть уведомление курса')} onClick={() => setNotice('')}>
            ×
          </button>
        </div>
      )}
      <div className="week-lesson-header" lang={lessonLocale}>
        <p className="week-content-language" lang={locale} role="status">
          {t(
            translatedDays.includes(state.day) ? 'course.contentEnglish' : 'course.contentRussian',
          )}
        </p>
        <span className="atlas-eyebrow">
          {locale === 'en' ? 'DAY' : tr('ДЕНЬ')} {state.day} · {lesson.minutes}
        </span>
        <h2 ref={title} tabIndex={-1}>
          {lesson.title}
        </h2>
        <p>{lesson.lead}</p>
      </div>
      <nav className="week-tabs" aria-label={tr('Этапы занятия')}>
        {displaySteps.map((s, i) => (
          <button
            key={s.id}
            aria-current={state.section === s.id ? 'step' : undefined}
            onClick={() => setState((x) => ({ ...x, section: s.id }))}
          >
            <span>0{i + 1}</span>
            {s.title}
          </button>
        ))}
      </nav>
      <div className="lesson-workspace">
        <article className="week-reading" lang={locale} key={`${state.day}-${state.section}`}>
          {state.section === 'read' && (
            <>
              <div className="week-objective">
                <strong>{tr('После занятия ты сможешь')}</strong>
                <p lang={lessonLocale}>{lesson.goal}</p>
                <small>
                  {tr('Перед началом:') + ' '}
                  <span lang={lessonLocale}>{lesson.prerequisite}</span>
                </small>
              </div>
              <p className="week-pacing">
                {tr(
                  'Три подхода по 20–30 минут: объяснение → практика → проверка и английский. Не спеши к следующему дню, если не можешь объяснить текущий.',
                )}
              </p>
              {lesson.sections.map((s) => (
                <section key={s.title} lang={lessonLocale}>
                  <h3>{s.title}</h3>
                  {s.body.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                </section>
              ))}
              <LessonPhoto key={state.day} day={state.day} />
              <div lang={lessonLocale}>
                <WeekDiagram day={state.day} {...lesson.diagram} />
              </div>
              {figure && (
                <figure className="week-technical-figure">
                  <img
                    src={`/${locale === 'en' ? 'illustrations-en' : 'illustrations'}/${figure.key}.svg`}
                    alt={figure.title}
                  />
                  <figcaption>
                    <strong>
                      {tr('Схема') + ' '}
                      {state.day}.1 · {figure.title}
                    </strong>
                    <p>{figure.shown}</p>
                    <p>
                      {tr('Как читать:') + ' '}
                      {figure.how}
                    </p>
                    <p>
                      {tr('Ошибка, которой избегаем:') + ' '}
                      {figure.error}
                    </p>
                  </figcaption>
                </figure>
              )}
              <Mechanism key={state.day} day={state.day} />
              <section className="week-worked">
                <span className="atlas-eyebrow">{tr('РАЗБЕРЁМ ПРИМЕР')}</span>
                <p lang={lessonLocale}>{lesson.example}</p>
              </section>
              <section>
                <h3>{tr('Типичные ошибки')}</h3>
                <ul>
                  {lesson.errors.map((e) => (
                    <li lang={lessonLocale} key={e}>
                      {e}
                    </li>
                  ))}
                </ul>
              </section>
              <Action onClick={() => go(state.day, 'practice')}>{tr('Перейти к практике')}</Action>
            </>
          )}
          {state.section === 'practice' && (
            <>
              {state.day >= 19 && <IndependentPractice day={state.day} />}
              <h3>{tr('Настоящие команды — в своей среде')}</h3>
              {state.day >= 19 ? (
                <>
                  <p>
                    {tr(
                      'Это проверяемая конфигурационная задача в браузере или Terminal. Она не выполняет команды из JSON и не создаёт облачные ресурсы. Для самостоятельных Git/Bash/Python/SQL упражнений дополнительно используй practice/automation; реальные локальные проверки и модели отмечены отдельно.',
                    )}
                  </p>
                  <details>
                    <summary>{tr('Команды для самостоятельной локальной практики')}</summary>
                    <p>
                      {tr(
                        'Terminal, корень проекта devops-quest. Python 3 и Git требуются для упражнений; команды не запускают AWS. Не вставляй слово WORKSPACE буквально — замени напечатанным путём в кавычках.',
                      )}
                    </p>
                    {state.day <= 34 ? (
                      <>
                        <Code code="python3 practice/automation/lab.py prepare" />
                        <p>
                          {tr(
                            'Открой report.py в созданной папке, исправь обработку списка сервисов. Проверяй:',
                          )}
                        </p>
                        <Code code={'python3 practice/automation/lab.py check "WORKSPACE"'} />
                        <p>
                          {tr(
                            'Инструкция и отдельные задания Git/Bash/SQL: practice/automation/README_RU.md. verify проверяет эталон и инструменты, а не твоё умение.',
                          )}
                        </p>
                      </>
                    ) : (
                      <>
                        <Code code={`node practice/cases/cli.mjs create ${state.day}`} />
                        <Code
                          code={`node practice/cases/cli.mjs check ${state.day} "INPUT_FILE"`}
                        />
                        <p>
                          {tr(
                            'Проверяется модель из JSON. Права, сеть и поведение настоящего provider или cluster проверяются отдельно.',
                          )}
                        </p>
                      </>
                    )}
                    {state.day === 90 && (
                      <>
                        <p>
                          {tr(
                            'Итоговый реальный HTTP/SQLite-проект: запуск → регрессия release → rollback → восстановление данных.',
                          )}
                        </p>
                        <Code code="python3 practice/capstone/app.py serve" />
                        <p>
                          {tr(
                            'Вторая вкладка Terminal: команды из practice/capstone/README_RU.md с SESSION из вывода сервера. Учебный сервер доступен только на loopback.',
                          )}
                        </p>
                      </>
                    )}
                  </details>
                  <CaseLab
                    key={state.day}
                    day={state.day}
                    draft={state.progress.drafts[lessonId(state.day)]}
                    onHint={() => update((d) => ({ ...d, helped: true }))}
                    onDraft={(raw) =>
                      setState((s) => ({
                        ...s,
                        progress: {
                          ...s.progress,
                          drafts: { ...s.progress.drafts, [lessonId(s.day)]: raw },
                        },
                        days: s.days.map((d, i) =>
                          i === s.day - 1 ? { ...d, practice: false } : d,
                        ),
                      }))
                    }
                  />
                </>
              ) : state.day <= 10 ? (
                <>
                  <p>
                    {tr(
                      'Веб-страница не исполняет эти команды и не получает доступ к Terminal. Приложенный комплект practice/week-one запускается отдельно в Docker. Все задания выполняются из /work внутри контейнера. На Mac не вводи пути /opt/quest и /work в обычном Terminal.',
                    )}
                  </p>
                  <details>
                    <summary>{tr('Подготовить лабораторию на Mac')}</summary>
                    <p>
                      {tr(
                        'Открой Docker Desktop. В Terminal перейди в корень проекта devops-quest. Первый запуск собирает образ; нужен доступ к официальному registry и apt-репозиторию Ubuntu. Затем:',
                      )}
                    </p>
                    <Code code={'bash practice/week-one/run.sh'} />
                    <p>
                      {tr('Откроется Bash внутри изолированной Linux-среды. Для проверки дня:')}
                    </p>
                    <Code code={`cd /work\nbash /opt/quest/check.sh ${state.day}`} />
                    <p>
                      {tr(
                        'Проверяются файлы и отдельные результаты, а не весь ход работы. Выход exit удаляет временную среду; перед ним скопируй наблюдения в заметку. Полная инструкция — practice/week-one/README_RU.md. Для дня 7 systemd не запускается.',
                      )}
                    </p>
                  </details>
                </>
              ) : (
                <>
                  <p>
                    {tr(
                      'Команды ниже выполняются в Terminal Mac из корня проекта, отдельно от браузера. Для сетевого lab нужны установленный Node.js и curl. Docker, AWS, sudo, публичные порты и реальные ключи не требуются.',
                    )}
                  </p>
                  <details>
                    <summary>{tr('Подготовить сетевую практику на Mac')}</summary>
                    <p>{tr('В первом окне Terminal запусти:')}</p>
                    <Code code="node practice/network/lab.mjs" />
                    <p>
                      {tr(
                        'Оставь окно открытым. Во втором выполняй запросы. По умолчанию app слушает 127.0.0.1:8091, proxy — 127.0.0.1:8092. Если порты заняты, не останавливай чужие процессы: выбери динамические порты по README.',
                      )}
                    </p>
                    <p>
                      {tr(
                        'SESSION_FILE в примерах замени точным путём sessionFile из startup. Если путь содержит пробелы, заключи его в кавычки. Фактические порты тоже смотри там. Остановить свои серверы: Control+C в первом окне. Дни 12, 13, 15, 17 используют fixtures; реальные DNS/TLS/SSH-инфраструктура и nginx этим lab не развёртываются. Для дня 18 запусти свежую сессию, чтобы увидеть исходный 502.',
                      )}
                    </p>
                  </details>
                </>
              )}
              {lesson.commands.map((c, i) => (
                <section className="week-command" key={c.code} lang={lessonLocale}>
                  <span className="atlas-eyebrow" lang={locale}>
                    {tr('КОМАНДА') + ' '}
                    {state.day}.{i + 1}
                  </span>
                  <h3>{c.purpose}</h3>
                  <Code code={c.code} />
                  <p>
                    <strong lang={locale}>{tr('Как читать:')}</strong> {c.flags}
                  </p>
                  <p>
                    <strong lang={locale}>{tr('Ожидаем:')}</strong> {c.expect}
                  </p>
                  <p>
                    <strong lang={locale}>{tr('Проверяем:')}</strong> {c.verify}
                  </p>
                </section>
              ))}
              <section className="week-assignment">
                <h3>{tr('Твоя задача')}</h3>
                <p lang={lessonLocale}>{lesson.task}</p>
                <h4>{tr('Новое условие — попробуй самостоятельно')}</h4>
                <p lang={lessonLocale}>{lesson.variant}</p>
              </section>
              <label className="week-field">
                {tr('Наблюдения и вывод (минимум 40 символов)')}
                <textarea
                  maxLength={6000}
                  value={work.notes}
                  onChange={(e) =>
                    update((d) => ({ ...d, notes: e.target.value, practice: false }))
                  }
                  placeholder={tr(
                    'Среда → команда → наблюдение → что это доказывает → ограничение',
                  )}
                />
              </label>
              <button
                className="atlas-small-button"
                disabled={work.notes.trim().length < 40 || !casePass}
                onClick={() => update((d) => ({ ...d, practice: true }))}
              >
                {work.practice
                  ? tr('Выполнение отмечено тобой ✓')
                  : tr('Сохранить своё выполнение практики')}
              </button>
              <p className="atlas-caption">
                {tr(
                  'Для дней 19–90 сначала исправь конфигурационную задачу. Это твоя отметка о практике. Приложение не проверяет Terminal и не выдаёт её за автоматический результат.',
                )}
              </p>
              <details
                onToggle={(e) => {
                  if (e.currentTarget.open) update((d) => ({ ...d, helped: true }));
                }}
              >
                <summary>{tr('Ответ и разбор — после своей попытки')}</summary>
                <p lang={lessonLocale}>{lesson.solution}</p>
              </details>
              <Action onClick={() => go(state.day, 'check')}>{tr('Проверить понимание')}</Action>
            </>
          )}
          {state.section === 'check' && (
            <>
              <h3>{tr('Вспомни без текста урока')}</h3>
              <p>
                {tr(
                  'Четыре вопроса и одно новое условие. Выбери ответы, затем проверь. После ошибки тема вернётся в повторение; правильный ответ после разбора отмечается как работа с поддержкой.',
                )}
              </p>
              {lesson.questions.map((q, i) => (
                <fieldset className="week-question" lang={lessonLocale} key={q.prompt}>
                  <legend>
                    <span lang={locale}>
                      {i === 4 ? tr('Новое условие') : tr('Вопрос {0}', i + 1)}.
                    </span>{' '}
                    {q.prompt}
                  </legend>
                  {q.options.map((o, j) => (
                    <label key={o}>
                      <input
                        type="radio"
                        name={`week-${state.day}-${i}`}
                        checked={work.answers[i] === j}
                        onChange={() =>
                          update((d) => ({
                            ...d,
                            answers: d.answers.map((a, k) => (k === i ? j : a)),
                            checked: false,
                            checkedOn: '',
                          }))
                        }
                      />
                      {o}
                    </label>
                  ))}
                  {work.checked && (
                    <div
                      className={
                        work.answers[i] === q.answer ? 'week-feedback good' : 'week-feedback'
                      }
                    >
                      <strong>
                        <span lang={locale}>
                          {work.answers[i] === q.answer ? tr('Верно.') : tr('Нужно исправить.')}
                        </span>
                      </strong>{' '}
                      {q.why}
                      {work.answers[i] !== q.answer && (
                        <ErrorExplanation
                          day={state.day}
                          prompt={q.prompt}
                          reason={q.why}
                          attempt={q.options[work.answers[i]]}
                          expected={q.options[q.answer]}
                          onOpen={() => update((d) => ({ ...d, helped: true }))}
                        />
                      )}
                    </div>
                  )}
                </fieldset>
              ))}
              <Action disabled={work.answers.some((a) => a < 0)} onClick={check}>
                {tr('Проверить пять ответов')}
              </Action>
              {ok && (
                <div className="week-objective">
                  <h3>{tr('Тест пройден')}</h3>
                  <p>
                    {tr(
                      'Теперь объясни тему вслух и своими словами на английском. Выбор вариантов — только часть навыка.',
                    )}
                  </p>
                  <Action onClick={() => go(state.day, 'english')}>
                    {tr('Сформулировать ответ')}
                  </Action>
                </div>
              )}
            </>
          )}
          {state.section === 'english' && (
            <>
              <span className="atlas-eyebrow">{tr('INTERVIEW · СВОЯ МЫСЛЬ ПРЕЖДЕ ОБРАЗЦА')}</span>
              <h3 lang="en">{lesson.english.en}</h3>
              <Speak text={lesson.english.en} />
              <details>
                <summary>{tr('Перевод вопроса')}</summary>
                <p>{lesson.english.ru}</p>
              </details>
              <label className="week-field">
                {tr('Твой ответ на английском')}
                <textarea
                  maxLength={4000}
                  value={work.english}
                  onChange={(e) => update((d) => ({ ...d, english: e.target.value }))}
                  placeholder="I would first… / In my training lab, I…"
                />
              </label>
              <Recorder
                key={lesson.day}
                answerLimit={4000}
                onTranscript={(text) => update((d) => ({ ...d, english: text.slice(0, 4000) }))}
              />
              <p>
                {tr(
                  'Ориентир: 3–5 предложений. Определение → действие → наблюдение → проверка. Текст сохраняется автоматически. Автоматической оценки свободной речи здесь нет.',
                )}
              </p>
              <button
                className="atlas-small-button"
                onClick={() => {
                  setShowExample((x) => !x);
                  update((d) => ({ ...d, helped: true }));
                }}
              >
                {showExample ? tr('Скрыть образец') : tr('Посмотреть образец и перевод')}
              </button>
              {showExample && (
                <div className="week-answer">
                  <h4>{tr('Пример B1–B2')}</h4>
                  <p lang="en">{lesson.english.answer}</p>
                  <Speak text={lesson.english.answer} />
                  <p>{lesson.english.translation}</p>
                  <strong>{tr('Почему подходит')}</strong>
                  <p lang={lessonLocale}>{lesson.english.logic}</p>
                </div>
              )}
              <section>
                <h3>{tr('Будь готов к уточнениям')}</h3>
                {lesson.english.follow.map(([en, ru]) => (
                  <div className="week-follow" key={en}>
                    <strong lang="en">{en}</strong>
                    <p>{ru}</p>
                  </div>
                ))}
                <p>
                  {tr(
                    'Ответь на оба вопроса без образца. Если не уверен, уточни условие: “Could you clarify which environment we are talking about?” — «Уточните, о каком окружении идёт речь?»',
                  )}
                </p>
              </section>
              <section className="week-phrase">
                <h3>{tr('Естественная рабочая фраза')}</h3>
                <p>{lesson.phrase}</p>
              </section>
              <h3>{tr('Шесть слов в контексте')}</h3>
              <p>
                {tr(
                  'Послушай, произнеси вслух и используй каждое слово в своём предложении. Голос зависит от браузера и ОС.',
                )}
              </p>
              <div className="week-vocabulary">
                {lesson.words.map((w) => (
                  <article key={w.en}>
                    <h4 lang="en">{w.en}</h4>
                    <span>{w.ru}</span>
                    <p lang="en">{w.example}</p>
                    <Speak text={`${w.en}. ${w.example}`} />
                  </article>
                ))}
              </div>
              {onOpenReview && (
                <section className="review-scope">
                  <p>
                    {tr(
                      'Закрепи эти слова отдельно от технической самопроверки. Расписание и оценки хранятся в английском тренажёре.',
                    )}
                  </p>
                  <button
                    className="atlas-small-button"
                    onClick={() =>
                      onOpenReview(
                        state.day,
                        lesson.words.map((w) => w.en),
                      )
                    }
                  >
                    {tr('Повторить слова этого урока')}
                  </button>
                </section>
              )}
              <Action onClick={() => go(state.day, 'review')}>{tr('Составить повторение')}</Action>
            </>
          )}
          {state.section === 'review' && (
            <>
              <h3>{tr('Подтверди понимание, затем вернись позже')}</h3>
              <ul>
                <li>
                  {tr('Могу своими словами объяснить:') + ' '}
                  <span lang={lessonLocale}>{lesson.goal}</span>
                </li>
                <li>{tr('Могу назвать наблюдение, которое подтверждает вывод, и его границы.')}</li>
                <li>{tr('Могу решить новое условие и ответить на два уточнения.')}</li>
              </ul>
              <div className="week-status">
                <p>
                  {tr('Тест:') + ' '}
                  <strong>{ok ? tr('5 из 5 верно') : tr('ещё не подтверждён')}</strong>
                </p>
                <p>
                  {tr('Практика:')}{' '}
                  <strong>
                    {work.practice ? tr('отмечена тобой') : tr('нужна заметка и своё выполнение')}
                  </strong>
                </p>
                <p>
                  {tr('Английский:')}{' '}
                  <strong>
                    {work.english.trim().length >= 40
                      ? tr('свой ответ сохранён')
                      : tr('добавь свой ответ')}
                  </strong>
                </p>
              </div>
              <p>
                {tr(
                  'Сначала вспомни, затем оцени себя. Самостоятельная оценка требует верного теста, проверенного сегодня. Для нового повторения используй кнопку новой попытки ниже. При успешных проверках в разные дни интервалы составляют 1, 3, 7, 14 и 30 дней от очередной проверки. Ошибка возвращает тему на сегодня; подсказка — на завтра. Повторные нажатия сегодня не продвигают этап.',
                )}
              </p>
              <div className="week-switch">
                <button
                  onClick={() => {
                    setState((s) => gradeDay(s, correct, 'again'));
                    setNotice(tr('Тема назначена на сегодня.'));
                  }}
                >
                  {tr('Пока не могу объяснить')}
                </button>
                <button
                  onClick={() => {
                    setState((s) => gradeDay(s, correct, 'hint'));
                    setNotice(tr('Повторение завтра: была нужна поддержка.'));
                  }}
                >
                  {tr('Нужна поддержка')}
                </button>
                <button
                  disabled={!ok || work.checkedOn !== dayKey()}
                  onClick={() => {
                    setState((s) => gradeDay(s, correct, 'good'));
                    setNotice(
                      work.helped
                        ? tr('Подсказка учтена: повторение завтра.')
                        : tr('Самопроверка сохранена. Следующая дата показана ниже.'),
                    );
                  }}
                >
                  {tr('Вспомнил самостоятельно')}
                </button>
              </div>
              {work.helped && (
                <p className="atlas-caption">
                  {tr(
                    'В этой попытке был разбор/образец. Для новой самостоятельной попытки сбрось только ответы теста кнопкой ниже, затем отвечай без поддержки.',
                  )}
                </p>
              )}
              <button
                className="atlas-small-button"
                onClick={() => {
                  update((d) => ({
                    ...d,
                    answers: emptyDay().answers,
                    checked: false,
                    checkedOn: '',
                    helped: false,
                  }));
                  go(state.day, 'check');
                }}
              >
                {tr('Новая попытка теста без подсказок')}
              </button>
              <p>
                <strong>{tr('Следующее повторение:')}</strong>{' '}
                {review?.due ?? tr('выбери оценку выше')}
                {review && tr(' · этап {0}', review.stage)}
              </p>
              {due.length > 0 && (
                <div>
                  <h4>{tr('Сейчас к повторению')}</h4>
                  {due.map((l) => (
                    <button
                      className="atlas-small-button"
                      key={l.day}
                      onClick={() => {
                        setState((s) => ({
                          ...s,
                          day: l.day,
                          section: 'check',
                          days: s.days.map((d, i) =>
                            i === l.day - 1
                              ? {
                                  ...d,
                                  answers: emptyDay().answers,
                                  checked: false,
                                  checkedOn: '',
                                  helped: false,
                                }
                              : d,
                          ),
                        }));
                      }}
                    >
                      {tr('День') + ' '}
                      {l.day}: {l.title}
                    </button>
                  ))}
                </div>
              )}
              {state.day < lessons.length ? (
                <Action onClick={() => go(state.day + 1)}>{tr('Следующий день')}</Action>
              ) : (
                <div className="week-objective">
                  <h3>{tr('Все 90 занятий доступны')}</h3>
                  <p>
                    {tr(
                      'Все девяносто занятий доступны. Повтори ошибки и выполни итоговую защиту на реальном локальном проекте. Конфигурационные модели помогают разобраться в механизме; они не заменяют самостоятельную работу с работающей системой.',
                    )}
                  </p>
                  <Action onClick={onBack}>{tr('К практике пути запроса')}</Action>
                </div>
              )}
            </>
          )}
          <aside className="week-sources">
            <h4>{tr('Основания и границы')}</h4>
            <p>
              {tr(
                'Авторские объяснения. Для Linux указана Ubuntu 24.04; сетевой HTTP-lab использует Node.js локально на Mac. DNS/TLS/SSH fixtures и реальные HTTP-запросы отмечены отдельно. Источники:',
              )}
            </p>
            {lesson.sources.map((u) => (
              <a key={u} href={u} target="_blank" rel="noreferrer">
                {u.replace('https://', '')}
              </a>
            ))}
            <p>
              {tr(
                'Сравнивай команды с документацией своей версии. Выполняй их только в указанном окружении и проверяй фактический результат.',
              )}
            </p>
          </aside>
        </article>
        <aside className="lesson-compass" aria-label={tr('Ориентир занятия')}>
          <span className="compass-label">{tr('СЕЙЧАС')}</span>
          <h3>{displaySteps.find((s) => s.id === state.section)?.title}</h3>
          <p>{tr(stageGuide[state.section].action)}</p>
          <hr />
          <span className="compass-label">{tr('ПЕРЕД СЛЕДУЮЩИМ ШАГОМ')}</span>
          <p>{tr(stageGuide[state.section].result)}</p>
          <small>
            {tr('День') + ' '}
            {state.day} / 90 · {tr(phase.title)}
          </small>
        </aside>
      </div>
      <footer className="week-backup">
        <strong>{tr('Сохрани свою работу')}</strong>
        <p>
          {tr(
            'Этот блок, атлас и библиотека имеют отдельные записи. Этот JSON переносит только текущий курс. Аудио и Terminal в него не входят.',
          )}
        </p>
        <div className="week-switch">
          <button
            onClick={() =>
              downloadFile(
                'devops-quest-course-progress.json',
                JSON.stringify(state, null, 2),
                'application/json',
              )
            }
          >
            {tr('Скачать результат курса')}
          </button>
          <button onClick={() => input.current?.click()}>{tr('Восстановить курс из JSON')}</button>
        </div>
        <input
          hidden
          ref={input}
          type="file"
          accept=".json,application/json"
          onChange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            if (file) void importResult(file);
          }}
          aria-label={tr('Файл курса')}
        />
      </footer>
      <dialog
        ref={dialog}
        className="atlas-plan-dialog"
        aria-labelledby="week-import-title"
        onCancel={() => setPending(null)}
        onClose={() => setPending(null)}
      >
        <h2 id="week-import-title">{tr('Восстановить курс?')}</h2>
        <p>
          {tr(
            'Ответы и место остановки будут заменены. Текущая попытка сохранится отдельно; сразу после импорта можно отменить замену. Атлас и библиотека не изменятся.',
          )}
        </p>
        <Action onClick={restore}>{tr('Восстановить курс')}</Action>
        <button className="atlas-small-button" onClick={() => setPending(null)}>
          {tr('Отмена')}
        </button>
      </dialog>
    </div>
  );
}
function Code({ code }: { code: string }) {
  const tr = useLearningText();
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');
  return (
    <div className="week-code">
      <pre>
        <code>{code}</code>
      </pre>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(code);
            setCopyStatus('copied');
          } catch {
            setCopyStatus('error');
          }
        }}
      >
        {copyStatus === 'copied'
          ? tr('Скопировано ✓')
          : copyStatus === 'error'
            ? tr('Повторить копирование')
            : tr('Копировать')}
      </button>
      <span role="status" className="week-copy-feedback">
        {copyStatus === 'error'
          ? tr('Не удалось скопировать. Выдели команду вручную и нажми Copy / Копировать.')
          : copyStatus === 'copied'
            ? tr('Команда скопирована.')
            : ''}
      </span>
    </div>
  );
}
