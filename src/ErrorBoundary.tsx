import { Component } from 'react';
import type { ReactNode, ErrorInfo } from 'react';
import { useLocale } from './i18n';
function LoadFailure() {
  const { t } = useLocale();
  return (
    <section className="workspace-load-error" role="alert">
      <h1 tabIndex={-1} ref={(node) => node?.focus()}>
        {t('error.title')}
      </h1>
      <p>{t('error.description')}</p>
      <button className="button" onClick={() => window.location.reload()}>
        {t('error.reload')}
      </button>
    </section>
  );
}
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(_error: Error, _info: ErrorInfo) {
    /* No learner data sent to third parties. */
  }
  render() {
    return this.state.failed ? <LoadFailure /> : this.props.children;
  }
}
