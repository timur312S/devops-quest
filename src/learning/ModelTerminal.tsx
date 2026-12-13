import { useLearningText } from './screen-locale';
import { useEffect, useRef } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
export function ModelTerminal({ history }: { history: { command: string; output: string }[] }) {
  const tr = useLearningText();
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    const term = new Terminal({
      disableStdin: true,
      convertEol: true,
      screenReaderMode: true,
      fontSize: 14,
      fontFamily: 'monospace',
      theme: { background: '#171717', foreground: '#f5f5f5' },
      scrollback: 1000,
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(host.current);
    const resize = () => {
      if (host.current?.clientWidth) fit.fit();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(host.current);
    term.writeln(tr('DEVOPS PRACTICE / МОДЕЛЬ · команды вводятся в поле ниже'));
    if (!history.length) term.writeln(tr('Начни с help или выбери команду исследования.'));
    for (const line of history) {
      term.writeln(`learner@model $ ${line.command}`);
      term.writeln(line.output);
    }
    return () => {
      observer.disconnect();
      term.dispose();
    };
  }, [history, tr]);
  return (
    <div
      ref={host}
      style={{
        height: 300,
        width: '100%',
        minWidth: 0,
        padding: 12,
        background: '#171717',
        boxSizing: 'border-box',
      }}
      aria-label={tr('Вывод терминала учебной модели')}
    />
  );
}
