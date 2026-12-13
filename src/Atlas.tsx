import { useLearningText } from './learning/screen-locale';
import { useState, useRef, useEffect, lazy, Suspense } from 'react';
import { Icon } from './Icons';
import { useLocale } from './i18n';
import { ATLAS_KEY, newAtlas, parseAtlas } from './atlas-model';
import type { AtlasState, AtlasView } from './atlas-model';
import { Action, downloadFile } from './atlas/ui';
import { Today } from './atlas/Today';
import type { CourseEntry } from './week/entry';
import type { LearningEntry } from './learning/entry';
import { Lesson } from './atlas/Lesson';
import { Laboratory } from './atlas/Laboratory';
import { Interview } from './atlas/Interview';
import curriculum from '../docs/curriculum/90-day-blueprint.json';
import './atlas.css';
import './week/week.css';
const LearningTools = lazy(() =>
  import('./learning/LearningTools').then((m) => ({ default: m.LearningTools })),
);
const Week = lazy(() => import('./week/Week').then((m) => ({ default: m.Week })));
function readAtlas(): { data: AtlasState; warning: string } {
  try {
    const raw = localStorage.getItem(ATLAS_KEY);
    if (!raw) return { data: newAtlas(), warning: '' };
    try {
      return { data: parseAtlas(raw), warning: '' };
    } catch {
      localStorage.setItem(ATLAS_KEY + '.recovery', raw);
      return {
        data: newAtlas(),
        warning:
          'Прежняя запись этого практикума повреждена. Её копия сохранена для восстановления; данные библиотеки не затронуты.',
      };
    }
  } catch {
    return {
      data: newAtlas(),
      warning: 'Браузер ограничил локальное сохранение. Можно пройти занятие и скачать результат.',
    };
  }
}
export function Atlas({ onOpenLibrary }: { onOpenLibrary: (id?: string) => void }) {
  const tr = useLearningText();
  const { t } = useLocale();
  const navigation: { id: AtlasView; label: string; icon: string }[] = [
    { id: 'today', label: t('shell.learn'), icon: 'home' },
    { id: 'lesson', label: t('shell.lesson'), icon: 'book' },
    { id: 'lab', label: t('shell.practice'), icon: 'terminal' },
    { id: 'interview', label: t('shell.interview'), icon: 'mic' },
  ];
  const [initial] = useState(readAtlas);
  const [state, setState] = useState(initial.data);
  const [notice, setNotice] = useState(initial.warning);
  const [saveOk, setSaveOk] = useState(!initial.warning);
  const [planOpen, setPlanOpen] = useState(false);
  const [weekOpen, setWeekOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [toolsEntry, setToolsEntry] = useState<LearningEntry | undefined>();
  const [weekEntry, setWeekEntry] = useState<CourseEntry | undefined>();
  function openCourse(entry?: CourseEntry) {
    setToolsOpen(false);
    setWeekEntry(entry);
    setWeekOpen(true);
  }
  const [pendingRestore, setPendingRestore] = useState<AtlasState | null>(null);
  const [canUndoRestore, setCanUndoRestore] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const planDialog = useRef<HTMLDialogElement>(null);
  const restoreDialog = useRef<HTMLDialogElement>(null);
  const importInput = useRef<HTMLInputElement>(null);
  const update = (fn: (s: AtlasState) => AtlasState) => setState(fn);
  useEffect(() => {
    try {
      localStorage.setItem(ATLAS_KEY, JSON.stringify(state));
      setSaveOk(true);
    } catch {
      setSaveOk(false);
      setNotice(
        tr('Не удалось сохранить практикум в браузере. Скачай результат через меню «Мои данные».'),
      );
    }
  }, [state]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    heading.current?.focus({ preventScroll: true });
  }, [state.view, weekOpen, toolsOpen]);
  useEffect(() => {
    if (planOpen) planDialog.current?.showModal();
    else planDialog.current?.close();
  }, [planOpen]);
  useEffect(() => {
    if (pendingRestore) restoreDialog.current?.showModal();
    else restoreDialog.current?.close();
  }, [pendingRestore]);
  async function readResult(file: File) {
    try {
      if (file.size > 2_000_000) throw new Error(tr('Размер файла превышает лимит практикума.'));
      setPendingRestore(parseAtlas(await file.text()));
    } catch (e) {
      setNotice(tr('Не удалось прочитать результат: {0}', (e as Error).message));
    }
  }
  function applyRestore() {
    if (!pendingRestore) return;
    try {
      localStorage.setItem(ATLAS_KEY + '.before-import', JSON.stringify(state));
    } catch {
      setNotice(
        tr(
          'Восстановление отменено: браузер не позволил сохранить резервную копию текущей попытки.',
        ),
      );
      setPendingRestore(null);
      return;
    }
    setState(pendingRestore);
    setPendingRestore(null);
    setCanUndoRestore(true);
    setNotice(
      tr(
        'Результат восстановлен из файла. Прежнюю попытку можно вернуть кнопкой «Отменить восстановление».',
      ),
    );
  }
  function undoRestore() {
    try {
      const raw = localStorage.getItem(ATLAS_KEY + '.before-import');
      if (!raw) throw new Error(tr('Резервная запись не найдена.'));
      setState(parseAtlas(raw));
      setCanUndoRestore(false);
      setNotice(tr('Прежняя попытка восстановлена.'));
    } catch (e) {
      setNotice((e as Error).message);
    }
  }
  function navigate(view: AtlasView, lessonStep?: number) {
    setToolsOpen(false);
    setWeekOpen(false);
    update((s) => ({ ...s, view, ...(lessonStep !== undefined ? { lessonStep } : {}) }));
  }
  const stages = [
    state.lessonDone,
    state.labs.guided.verified,
    state.labs.transfer.verified,
    state.interview.complete || !!state.interview.history?.length,
  ];
  const finished = stages.filter(Boolean).length;
  return (
    <div className={`atlas ${state.motion ? '' : 'atlas-reduce-motion'}`}>
      <a className="atlas-skip" href="#atlas-content">
        {t('shell.skipToContent')}
      </a>
      <input
        ref={importInput}
        type="file"
        accept="application/json,.json"
        hidden
        aria-label={tr('Файл результата практикума')}
        onChange={(e) => {
          const file = e.currentTarget.files?.[0];
          e.currentTarget.value = '';
          if (file) void readResult(file);
        }}
      />
      <aside className="atlas-sidebar">
        <button
          className="atlas-brand"
          onClick={() => navigate('today')}
          aria-label={t('shell.home')}
        >
          <span className="atlas-brand-mark">
            <img src="/brand/mark.svg" alt="" width={38} height={38} />
          </span>
          <span>
            DevOps
            <span className="atlas-brand-second">Practice</span>
          </span>
        </button>
        <div className="atlas-sidebar-caption">{t('shell.motto')}</div>
        <nav className="atlas-nav" aria-label={t('shell.learningSections')}>
          {navigation
            .filter((n) => n.id !== 'lesson')
            .map((n) => (
              <button
                key={n.id}
                className={
                  (
                    n.id === 'today'
                      ? !toolsOpen && (weekOpen || state.view === 'today')
                      : !toolsOpen && !weekOpen && state.view === n.id
                  )
                    ? 'is-active'
                    : ''
                }
                aria-current={
                  (
                    n.id === 'today'
                      ? !toolsOpen && (weekOpen || state.view === 'today')
                      : !toolsOpen && !weekOpen && state.view === n.id
                  )
                    ? 'page'
                    : undefined
                }
                onClick={() => navigate(n.id)}
              >
                <Icon name={n.icon} size={21} />
                {n.label}
                {n.id === 'lab' && state.labs.guided.verified && (
                  <span className="atlas-nav-check">✓</span>
                )}
              </button>
            ))}
        </nav>
        <button
          className="atlas-plan-link atlas-tools-link"
          aria-current={toolsOpen ? 'page' : undefined}
          onClick={() => {
            setToolsEntry(undefined);
            setToolsOpen(true);
            setWeekOpen(false);
          }}
        >
          {t('shell.searchReview')} <span>↗</span>
        </button>
        <div className="atlas-sidebar-divider" />
        <button className="atlas-library-link" onClick={() => onOpenLibrary()}>
          <Icon name="route" size={20} />
          <span>
            {t('shell.library')}
            <small>{t('shell.librarySubtitle')}</small>
          </span>
          <span>↗</span>
        </button>
        <button className="atlas-plan-link" onClick={() => setPlanOpen(true)}>
          {t('shell.coursePlan')} <span>↗</span>
        </button>
        <details className="atlas-sidebar-bottom">
          <summary>{t('shell.myData')}</summary>
          <div className="atlas-mini-orbit" aria-hidden="true">
            <span />
            <span />
            <i />
          </div>
          <p>
            {tr('Большие системы.')}
            <br />
            <strong>{tr('Понятные шаги.')}</strong>
          </p>
          {weekOpen ? (
            <small>{tr('Экспорт и восстановление курса — внизу занятия.')}</small>
          ) : (
            <>
              <button
                className="atlas-save"
                onClick={() =>
                  downloadFile(
                    'devops-quest-practicum.json',
                    JSON.stringify(state, null, 2),
                    'application/json',
                  )
                }
              >
                <Icon name="download" size={16} />
                {tr('Скачать мой результат')}
              </button>
              <button className="atlas-restore" onClick={() => importInput.current?.click()}>
                <Icon name="upload" size={15} />
                {tr('Восстановить из файла')}
              </button>
            </>
          )}
          <small>{tr('Данные хранятся на этом устройстве. Для переноса скачай JSON.')}</small>
        </details>
      </aside>
      <main className="atlas-main" id="atlas-content">
        <header className="atlas-topbar">
          <div>
            <span className="atlas-breadcrumb">
              {weekOpen
                ? t('shell.fullCourse')
                : state.view === 'today' || state.view === 'interview'
                  ? 'DEVOPS PRACTICE'
                  : t('shell.networkPracticum')}
            </span>
            <span className="atlas-topbar-dot">/</span>
            <span>
              {weekOpen
                ? t('shell.learningRoute')
                : state.view === 'today'
                  ? t('shell.coursePracticeInterviews')
                  : navigation.find((n) => n.id === state.view)?.label}
            </span>
          </div>
          <div className="atlas-topbar-right">
            {!weekOpen && (
              <>
                <span className="atlas-save-state">
                  <i />
                  {saveOk ? t('shell.saved') : t('shell.unsaved')}
                </span>
              </>
            )}
            <button
              className="atlas-motion-toggle"
              aria-label={state.motion ? t('shell.motionOff') : t('shell.motionOn')}
              aria-pressed={state.motion}
              onClick={() => update((s) => ({ ...s, motion: !s.motion }))}
            >
              <Icon name={state.motion ? 'spark' : 'stop'} size={18} />
            </button>
            <span className="atlas-avatar" aria-label={t('shell.personalPractice')}>
              DP
            </span>
          </div>
        </header>
        {notice && (
          <div className="atlas-notice" role="status">
            <span>{tr(notice)}</span>
            {canUndoRestore && (
              <button className="atlas-inline-link" onClick={undoRestore}>
                {tr('Отменить восстановление')}
              </button>
            )}
            <button aria-label={t('shell.dismiss')} onClick={() => setNotice('')}>
              <Icon name="close" size={17} />
            </button>
          </div>
        )}
        <div className="atlas-page" key={weekOpen ? 'week' : state.view}>
          {toolsOpen ? (
            <Suspense fallback={<p role="status">{t('shell.openingTools')}</p>}>
              <LearningTools
                key={toolsEntry?.day ?? 'all'}
                entry={toolsEntry}
                onQuestion={(id) => onOpenLibrary(id)}
                onBack={() => {
                  if (toolsEntry?.day) openCourse({ day: toolsEntry.day, section: 'english' });
                  else setToolsOpen(false);
                }}
                onLesson={(day) => openCourse({ day })}
              />
            </Suspense>
          ) : weekOpen ? (
            <Suspense fallback={<p role="status">{t('shell.openingCourse')}</p>}>
              <Week
                onBack={() => navigate('today')}
                entry={weekEntry}
                onOpenReview={(day, words) => {
                  setToolsEntry({ tab: 'review', day, words });
                  setWeekOpen(false);
                  setToolsOpen(true);
                }}
              />
            </Suspense>
          ) : (
            <>
              <h1 ref={heading} tabIndex={-1} className="atlas-sr-only">
                {state.view === 'today'
                  ? tr('Главная: курс, практика и интервью')
                  : state.view === 'interview'
                    ? tr('Практика интервью')
                    : tr(
                        '{0}: почему приложение не открывается',
                        navigation.find((n) => n.id === state.view)?.label,
                      )}
              </h1>
              {state.view === 'today' && (
                <Today
                  state={state}
                  finished={finished}
                  navigate={navigate}
                  onOpenWeek={openCourse}
                  onOpenPlan={() => setPlanOpen(true)}
                />
              )}
              {state.view === 'lesson' && (
                <Lesson state={state} update={update} navigate={navigate} />
              )}
              {state.view === 'lab' && (
                <Laboratory state={state} update={update} navigate={navigate} />
              )}
              {state.view === 'interview' && (
                <Interview state={state} update={update} navigate={navigate} />
              )}
            </>
          )}
        </div>
        <footer className="atlas-footer">
          <div className="atlas-mobile-tools">
            <button onClick={() => openCourse()}>{tr('Курс ↗')}</button>
            <button onClick={() => setPlanOpen(true)}>{tr('Программа 90 дней ↗')}</button>
            {!weekOpen && (
              <>
                <button
                  onClick={() =>
                    downloadFile(
                      'devops-quest-practicum.json',
                      JSON.stringify(state, null, 2),
                      'application/json',
                    )
                  }
                >
                  {tr('Скачать результат ↓')}
                </button>
                <button onClick={() => importInput.current?.click()}>{tr('Восстановить ↑')}</button>
              </>
            )}
          </div>
          <span>DevOps Practice</span>
          <span>{t('shell.footer')}</span>
        </footer>
      </main>
      <dialog
        ref={planDialog}
        className="atlas-plan-dialog"
        aria-labelledby="atlas-plan-title"
        onCancel={() => setPlanOpen(false)}
        onClose={() => setPlanOpen(false)}
      >
        <div className="atlas-dialog-heading">
          <div>
            <span className="atlas-eyebrow">{tr('КАРТА ПОДГОТОВКИ')}</span>
            <h2 id="atlas-plan-title">{tr('От основ к самостоятельности')}</h2>
          </div>
          <button
            className="atlas-round-button"
            aria-label={tr('Закрыть программу')}
            onClick={() => setPlanOpen(false)}
          >
            <Icon name="close" />
          </button>
        </div>
        <p>
          {tr(
            'Все 90 занятий доступны в разделе «Курс». Сетевой практикум открыт в атласе. В курсе различаются конфигурационные модели и исполняемая практика; дополнительная библиотека доступна через «Библиотека».',
          )}
        </p>
        <ol className="atlas-plan-list">
          {curriculum.phases.map((p) => (
            <li key={p.id}>
              <span>
                {String(p.startDay).padStart(2, '0')}—{p.endDay}
              </span>
              <div>
                <button
                  className="learning-plan-go"
                  onClick={() => {
                    setPlanOpen(false);
                    openCourse({ day: p.startDay });
                  }}
                >
                  {tr(p.title)} ↗
                </button>
                <small>{tr('Этап программы · подробные темы сохранены в проекте')}</small>
              </div>
            </li>
          ))}
        </ol>
        <p className="atlas-caption">
          {tr(
            'Сложность растёт постепенно. Самостоятельность подтверждается задачами; календарь не присваивает профессиональный стаж.',
          )}
        </p>
      </dialog>
      <dialog
        ref={restoreDialog}
        className="atlas-plan-dialog"
        aria-labelledby="atlas-restore-title"
        onCancel={() => setPendingRestore(null)}
        onClose={() => setPendingRestore(null)}
      >
        <span className="atlas-eyebrow">{tr('ВОССТАНОВЛЕНИЕ ПРАКТИКУМА')}</span>
        <h2 id="atlas-restore-title">{tr('Продолжить из сохранённого файла?')}</h2>
        <p>
          {tr(
            'Будут восстановлены ответы, лабораторные, история интервью и место остановки. Текущая попытка сохранится в браузере как резервная. Прогресс учебной библиотеки не изменится.',
          )}
        </p>
        <div className="atlas-interview-end-actions">
          <Action onClick={applyRestore} icon="upload">
            {tr('Восстановить практикум')}
          </Action>
          <button className="atlas-small-button" onClick={() => setPendingRestore(null)}>
            {tr('Отмена')}
          </button>
        </div>
      </dialog>
    </div>
  );
}
