import { useLearningText } from './screen-locale';
import { useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import JsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import 'monaco-editor/esm/vs/language/json/monaco.contribution';
(
  self as typeof self & { MonacoEnvironment: { getWorker: (id: string, label: string) => Worker } }
).MonacoEnvironment = {
  getWorker: (_: string, label: string) =>
    label === 'json' ? new JsonWorker() : new EditorWorker(),
};
loader.config({ monaco });
export function ConfigEditor({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (s: string) => void;
  label: string;
}) {
  const tr = useLearningText();
  const [simple, setSimple] = useState(false);
  return (
    <div>
      <div className="week-switch">
        <button type="button" aria-pressed={!simple} onClick={() => setSimple(false)}>
          {tr('Редактор кода')}
        </button>
        <button type="button" aria-pressed={simple} onClick={() => setSimple(true)}>
          {tr('Простой текст')}
        </button>
      </div>
      <p>
        {tr(
          'JSON-конфигурация учебной модели. Редактор не выполняет код. Escape, затем Tab — выйти из редактора.',
        )}
      </p>
      {simple ? (
        <label className="week-field">
          {label}
          <textarea
            value={value}
            maxLength={12000}
            spellCheck={false}
            onChange={(e) => onChange(e.target.value)}
          />
        </label>
      ) : (
        <Editor
          height="340px"
          language="json"
          value={value}
          theme="vs"
          loading={<p role="status">{tr('Загружаем локальный редактор…')}</p>}
          onChange={(v) => {
            if ((v ?? '').length <= 12000) onChange(v ?? '');
          }}
          options={{
            ariaLabel: label,
            minimap: { enabled: false },
            fontSize: 15,
            wordWrap: 'on',
            scrollBeyondLastLine: false,
            automaticLayout: true,
            tabSize: 2,
            accessibilitySupport: 'on',
            tabFocusMode: true,
            stickyScroll: { enabled: false },
          }}
        />
      )}
    </div>
  );
}
