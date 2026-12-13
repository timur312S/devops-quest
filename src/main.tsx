import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Atlas } from './Atlas';
import { LocaleProvider, LanguageSwitch, useLocale } from './i18n';
import { ErrorBoundary } from './ErrorBoundary';
import { needsProgressReload } from './cross-tab';
import { LearningActivityProvider } from './activity';
import './styles.css';
import './editorial.css';
import './product-ui.css';

const BackupPanel = lazy(() =>
  import('./BackupPanel').then((module) => ({ default: module.BackupPanel })),
);
const Library = lazy(() => import('./App').then((module) => ({ default: module.App })));
function Workspace() {
  const { t } = useLocale();
  const [library, setLibrary] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const backupTrigger = useRef<HTMLButtonElement>(null);
  const [questionId, setQuestionId] = useState<string | undefined>();
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (needsProgressReload(event.key, event.oldValue, event.newValue)) window.location.reload();
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, []);
  const returnContext = useRef<{ focus: HTMLElement | null; scroll: number } | null>(null);
  useEffect(() => {
    if (library || !returnContext.current) return;
    const saved = returnContext.current;
    const frame = requestAnimationFrame(() => {
      const focus = saved.focus?.isConnected
        ? saved.focus
        : document.querySelector<HTMLElement>('.workspace-atlas h1');
      focus?.focus({ preventScroll: true });
      window.scrollTo({ top: saved.scroll, behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, [library]);
  return (
    <>
      <div className="workspace-utilities" aria-label={t('shell.myData')}>
        <LanguageSwitch />
        <ErrorBoundary>
          {backupOpen ? (
            <Suspense fallback={<span role="status">{t('shell.loading')}</span>}>
              <BackupPanel
                initialOpen
                onClose={() => {
                  setBackupOpen(false);
                  requestAnimationFrame(() => backupTrigger.current?.focus());
                }}
              />
            </Suspense>
          ) : (
            <button
              className="backup-open"
              ref={backupTrigger}
              aria-haspopup="dialog"
              onClick={() => setBackupOpen(true)}
            >
              {t('backup.allData')}
            </button>
          )}
        </ErrorBoundary>
      </div>
      <div className="workspace-atlas" hidden={library}>
        <LearningActivityProvider active={!library && !backupOpen}>
          <ErrorBoundary>
            <Atlas
              onOpenLibrary={(id) => {
                returnContext.current = {
                  focus:
                    document.activeElement instanceof HTMLElement ? document.activeElement : null,
                  scroll: window.scrollY,
                };
                setQuestionId(id);
                setLibrary(true);
              }}
            />
          </ErrorBoundary>
        </LearningActivityProvider>
      </div>
      {library && (
        <>
          <button className="atlas-library-return" onClick={() => setLibrary(false)}>
            ← {t('shell.returnToLearning')}
          </button>
          <LearningActivityProvider active={!backupOpen}>
            <ErrorBoundary>
              <Suspense fallback={<p role="status">{t('shell.openingLibrary')}</p>}>
                <Library initialQuestionId={questionId} />
              </Suspense>
            </ErrorBoundary>
          </LearningActivityProvider>
        </>
      )}
    </>
  );
}
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LocaleProvider>
      <Workspace />
    </LocaleProvider>
  </React.StrictMode>,
);
