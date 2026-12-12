import { useEffect, useId, useRef, useState } from 'react';
import {
  BACKUP_LIMIT,
  BackupTransactionError,
  backupSections,
  exportAllProgress,
  exportPreImportSnapshot,
  hasUndoSnapshot,
  parseAllBackup,
  restoreAllProgress,
  undoAllRestore,
} from './backup';
import type { AllBackup } from './backup';
import { useLocale } from './i18n';

function download(name: string, contents: string) {
  const url = URL.createObjectURL(new Blob([contents], { type: 'application/json' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function BackupPanel({
  initialOpen = false,
  onClose,
}: {
  initialOpen?: boolean;
  onClose?: () => void;
} = {}) {
  const { t, locale } = useLocale();
  const sectionNames = {
    library: t('backup.library'),
    practicum: t('backup.atlas'),
    course: t('backup.course'),
    english: t('backup.review'),
  };
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [notice, setNotice] = useState('');
  const [error, setError] = useState(false);
  const [errorDetails, setErrorDetails] = useState('');
  const [fatal, setFatal] = useState(false);
  const [canUndo, setCanUndo] = useState(false);
  const [pending, setPending] = useState<AllBackup | null>(null);
  const [confirmUndo, setConfirmUndo] = useState(false);
  useEffect(() => {
    if (initialOpen) open();
    // The initial dialog request belongs to the mount, not to locale changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  function report(cause: unknown) {
    setError(true);
    setErrorDetails(cause instanceof Error ? cause.message : String(cause));
    setNotice(t('backup.failed'));
    if (cause instanceof BackupTransactionError && cause.rollbackFailed) setFatal(true);
  }
  function open() {
    setPending(null);
    setConfirmUndo(false);
    setNotice('');
    setError(false);
    try {
      setCanUndo(hasUndoSnapshot(localStorage));
    } catch (e) {
      setCanUndo(false);
      report(e);
    }
    dialog.current?.showModal();
  }
  function close() {
    if (!fatal) dialog.current?.close();
  }
  function finish(action: () => void) {
    try {
      action();
      // All learning components must reload their saved state before another edit.
      window.location.reload();
    } catch (e) {
      report(e);
    }
  }
  return (
    <>
      {!initialOpen && (
        <button className="atlas-plan-link backup-open" onClick={open} aria-haspopup="dialog">
          {t('backup.allData')}
        </button>
      )}
      <dialog
        ref={dialog}
        className="modal all-backup-dialog"
        aria-labelledby={titleId}
        style={{ width: 'min(640px, calc(100vw - 32px))', maxHeight: '85vh', overflow: 'auto' }}
        onCancel={(event) => {
          if (fatal) event.preventDefault();
        }}
        onClose={() => {
          if (!fatal) onClose?.();
        }}
      >
        <div className="modal-top">
          <h2 id={titleId}>{t('backup.allData')}</h2>
          <button disabled={fatal} onClick={close} aria-label={t('backup.close')}>
            {t('backup.close')}
          </button>
        </div>
        <p>{t('backup.description')}</p>
        <p>{t('backup.localOnly')}</p>
        <p>{t('backup.exclusions')}</p>
        {notice && <p role={error ? 'alert' : 'status'}>{notice}</p>}
        {error && errorDetails && (
          <details>
            <summary>{t('backup.failureDetails')}</summary>
            <p>{errorDetails}</p>
          </details>
        )}
        {fatal ? (
          <div>
            <p role="alert">{t('backup.fatal')}</p>
            <button
              onClick={() => {
                try {
                  download(
                    'devops-practice-before-import-raw.json',
                    exportPreImportSnapshot(localStorage),
                  );
                } catch (e) {
                  report(e);
                }
              }}
            >
              {t('backup.downloadRecovery')}
            </button>
            <button onClick={() => window.location.reload()}>{t('error.reload')}</button>
          </div>
        ) : (
          <>
            <div className="week-switch">
              <button
                onClick={() => {
                  try {
                    const data = exportAllProgress(localStorage);
                    download('devops-practice-all-progress.json', JSON.stringify(data, null, 2));
                    setError(false);
                    setNotice(t('backup.saved'));
                  } catch (e) {
                    report(e);
                  }
                }}
              >
                {t('backup.export')}
              </button>
              <button onClick={() => input.current?.click()}>{t('backup.import')}</button>
              {canUndo && (
                <button
                  onClick={() => {
                    setPending(null);
                    setConfirmUndo(true);
                  }}
                >
                  {t('backup.undo')}
                </button>
              )}
            </div>
            <input
              ref={input}
              hidden
              type="file"
              accept=".json,application/json"
              aria-label={t('backup.fileLabel')}
              onChange={async (event) => {
                const file = event.currentTarget.files?.[0];
                event.currentTarget.value = '';
                if (!file) return;
                setPending(null);
                setConfirmUndo(false);
                try {
                  if (file.size > BACKUP_LIMIT) throw new Error(t('backup.tooLarge'));
                  setPending(parseAllBackup(await file.text()));
                  setNotice(t('backup.checked'));
                  setError(false);
                } catch (e) {
                  report(e);
                }
              }}
            />
            {pending && (
              <section aria-label={t('backup.previewTitle')}>
                <h3>{t('backup.previewTitle')}</h3>
                <p>{t('backup.previewDescription')}</p>
                <p>
                  {t('backup.createdAt')}:{' '}
                  {new Date(pending.exportedAt).toLocaleString(locale === 'ru' ? 'ru-RU' : 'en-US')}
                  .
                </p>
                <ul>
                  {backupSections.map((s) => (
                    <li key={s}>
                      {sectionNames[s]}:{' '}
                      {pending.sections[s] === null ? t('backup.absentClear') : t('backup.present')}
                    </li>
                  ))}
                </ul>
                <p>{t('backup.reloadAfter')}</p>
                <button onClick={() => finish(() => restoreAllProgress(localStorage, pending))}>
                  {t('backup.apply')}
                </button>
                <button onClick={() => setPending(null)}>{t('backup.cancel')}</button>
              </section>
            )}
            {confirmUndo && (
              <section aria-label={t('backup.undoTitle')}>
                <h3>{t('backup.undoTitle')}</h3>
                <p>{t('backup.undoDescription')}</p>
                <button onClick={() => finish(() => undoAllRestore(localStorage))}>
                  {t('backup.undoApply')}
                </button>
                <button onClick={() => setConfirmUndo(false)}>{t('backup.cancel')}</button>
              </section>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
