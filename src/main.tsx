import React, { lazy, Suspense, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Atlas } from './Atlas';
import './styles.css';
import './editorial.css';
import './product-ui.css';

const Library = lazy(() => import('./App').then((module) => ({ default: module.App })));
function Workspace() {
  const [library, setLibrary] = useState(false);
  const [questionId, setQuestionId] = useState<string | undefined>();
  return library ? (
    <>
      <button className="atlas-library-return" onClick={() => setLibrary(false)}>
        ← Вернуться к обучению
      </button>
      <Suspense fallback={<p>Открываем библиотеку…</p>}>
        <Library initialQuestionId={questionId} />
      </Suspense>
    </>
  ) : (
    <Atlas
      onOpenLibrary={(id) => {
        setQuestionId(id);
        setLibrary(true);
      }}
    />
  );
}
createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Workspace />
  </React.StrictMode>,
);
