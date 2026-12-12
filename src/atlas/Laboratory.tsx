import { useState, useRef, useEffect, lazy, Suspense } from 'react';
const ModelTerminal = lazy(() =>
  import('../learning/ModelTerminal').then((m) => ({ default: m.ModelTerminal })),
);
import { Icon } from '../Icons';
import { Action, Tag } from './ui';
import type { Shared } from './ui';
import type { LabState, LabConfig } from '../atlas-model';
import {
  newLab,
  recordCommand,
  changeConfig,
  labChecks,
  composeText,
  checkLab,
  APP_PORT,
} from '../atlas-model';
import { commands } from './content';
export function Laboratory({ state, update, navigate }: Shared) {
  const id = state.activeCase,
    lab = state.labs[id];
  const [command, setCommand] = useState('');
  const [terminalMode, setTerminalMode] = useState(false);
  const [draftConfig, setDraftConfig] = useState<LabConfig>(lab.config);
  const [error, setError] = useState('');
  const [tab, setTab] = useState<'terminal' | 'config'>('terminal');
  const [showChecks, setShowChecks] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const terminal = useRef<HTMLDivElement>(null);
  useEffect(() => {
    setDraftConfig(lab.config);
    setShowChecks(false);
    setError('');
    setResetOpen(false);
    setCommand('');
  }, [id]);
  useEffect(() => {
    terminal.current?.scrollTo({ top: terminal.current.scrollHeight, behavior: 'instant' });
  }, [lab.history.length]);
  function edit(fn: (l: LabState) => LabState) {
    update((s) => ({ ...s, labs: { ...s.labs, [id]: fn(s.labs[id]) } }));
  }
  function run(text: string) {
    if (!text.trim()) return;
    edit((l) => recordCommand(l, text));
    setCommand('');
    setTab('terminal');
    setShowChecks(false);
  }
  function apply() {
    try {
      const next = changeConfig(lab, draftConfig);
      edit(() => next);
      setError('');
      setShowChecks(false);
      setTab('terminal');
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const hints =
    id === 'guided'
      ? [
          'Сравни наблюдения: запущен ли сервис и какой адрес указан в его журнале?',
          'Сопоставь порт назначения в compose.yaml с портом, который слушает процесс.',
          'Процесс слушает 5000. Направь порт хоста 8080 на порт контейнера 5000, примени настройку и повтори HTTP-запрос.',
        ]
      : [
          'Порты уже совпадают. Найди, на каком адресе внутри контейнера слушает процесс.',
          '127.0.0.1 внутри контейнера — его собственный loopback. Соединение через опубликованный порт приходит с другого интерфейса.',
          'Измени адрес приложения на 0.0.0.0 внутри контейнера. Публикация хоста при этом остаётся ограничена 127.0.0.1. Примени и проверь HTTP-запрос.',
        ];
  const checks = labChecks(lab);
  const hasDraftChanges = JSON.stringify(draftConfig) !== JSON.stringify(lab.config);
  return (
    <>
      <div className="atlas-page-heading">
        <div>
          <span className="atlas-eyebrow">ПОНЯТЬ ЧЕРЕЗ ДЕЙСТВИЕ</span>
          <h2>Найди причину. Проверь решение.</h2>
          <p>Наблюдение → гипотеза → изменение → новый запрос.</p>
        </div>
        <Tag tone="sand">Симуляция в браузере</Tag>
      </div>
      <div className="atlas-case-switch" role="group" aria-label="Учебный случай">
        <button
          aria-pressed={id === 'guided'}
          onClick={() => update((s) => ({ ...s, activeCase: 'guided' }))}
        >
          01 · Первое расследование {state.labs.guided.verified && '✓'}
        </button>
        <button
          aria-pressed={id === 'transfer'}
          onClick={() => update((s) => ({ ...s, activeCase: 'transfer' }))}
        >
          02 · Новое условие {state.labs.transfer.verified && '✓'}
        </button>
      </div>
      <div className="atlas-lab-layout">
        <section className="atlas-lab-brief">
          <span className="atlas-eyebrow">ЗАДАЧА {id === 'guided' ? '01' : '02'}</span>
          <h3>{id === 'guided' ? 'Running, но не отвечает.' : 'Порты совпадают. А сайт?'}</h3>
          <p>
            {id === 'guided'
              ? 'Разработчик запустил контейнер. При обращении к http://localhost:8080/healthz ответа нет. Выясни причину и восстанови доступ.'
              : 'После другого изменения порт назначения уже верный. Но тот же запрос снова не проходит. Проверь новое объяснение, не повторяя прежнее исправление автоматически.'}
          </p>
          <a className="atlas-workbench-jump" href="#atlas-workbench">
            Перейти к рабочей среде ↓
          </a>
          <div className="atlas-goal">
            <Icon name="target" size={20} />
            <div>
              <strong>Критерий результата</strong>
              <p>
                Запрос к порту хоста 8080 получает HTTP 200 и ожидаемый JSON. Перед выводом получи
                диагностические данные.
              </p>
            </div>
          </div>
          <p className="atlas-caption">
            Среда — детерминированная учебная модель. Команды не запускаются на Mac и не обращаются
            к реальному Docker или AWS. Вывод упрощён.
          </p>
          <details className="atlas-lab-help">
            <summary>Что означают команды?</summary>
            <dl>
              <dt>docker compose ps</dt>
              <dd>Статус сервиса и опубликованные порты.</dd>
              <dt>docker compose logs web</dt>
              <dd>Журнал процесса приложения.</dd>
              <dt>cat compose.yaml</dt>
              <dd>Текущая конфигурация модели.</dd>
              <dt>ss -lnt</dt>
              <dd>Слушающие TCP-сокеты внутри учебного контейнера.</dd>
              <dt>curl -i …/healthz</dt>
              <dd>Запрос с хоста и HTTP-ответ модели.</dd>
            </dl>
          </details>
          <button
            className="atlas-hint-button"
            disabled={lab.hints === 3}
            onClick={() => edit((l) => ({ ...l, hints: Math.min(3, l.hints + 1) }))}
          >
            <Icon name="spark" size={18} />
            {lab.hints ? 'Ещё подсказка' : 'Нужен ориентир'}
            <span>{lab.hints}/3</span>
          </button>
          {lab.hints > 0 && (
            <div className="atlas-hint" role="status">
              {hints[lab.hints - 1]}
            </div>
          )}
          <div className="atlas-reset-area">
            {!resetOpen ? (
              <button className="atlas-inline-link" onClick={() => setResetOpen(true)}>
                Начать этот случай заново
              </button>
            ) : (
              <div>
                <p>Сбросить только этот случай? Его команды и результат будут очищены.</p>
                <button
                  className="atlas-small-button"
                  onClick={() => {
                    edit(() => newLab(id));
                    setDraftConfig(newLab(id).config);
                    setResetOpen(false);
                    setShowChecks(false);
                    setError('');
                    setCommand('');
                    setTab('terminal');
                  }}
                >
                  Сбросить случай
                </button>
                <button className="atlas-inline-link" onClick={() => setResetOpen(false)}>
                  Отмена
                </button>
              </div>
            )}
          </div>
        </section>
        <section className="atlas-workbench" id="atlas-workbench" aria-label="Рабочая среда модели">
          <div className="atlas-workbench-top">
            <div className="atlas-window-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <span>training-web / sandbox</span>
            <span>
              <i className="atlas-status-dot" />
              Браузерная модель
            </span>
          </div>
          <div className="atlas-workbench-tabs">
            <button aria-pressed={tab === 'terminal'} onClick={() => setTab('terminal')}>
              <Icon name="terminal" size={17} />
              Терминал модели
            </button>
            <button
              aria-pressed={tab === 'config'}
              onClick={() => {
                setDraftConfig(lab.config);
                setTab('config');
              }}
            >
              <Icon name="settings" size={17} />
              Настройки сервиса
            </button>
          </div>
          {tab === 'terminal' ? (
            <>
              <div className="atlas-command-shortcuts" aria-label="Команды исследования">
                {commands.map((c) => (
                  <button key={c} title={c} onClick={() => run(c)}>
                    {c.startsWith('curl')
                      ? 'HTTP-запрос'
                      : c === 'ss -lnt'
                        ? 'Сокеты'
                        : c === 'cat compose.yaml'
                          ? 'Файл Compose'
                          : c.endsWith('ps')
                            ? 'Статус'
                            : 'Журнал'}
                  </button>
                ))}
              </div>
              <button className="atlas-inline-link" onClick={() => setTerminalMode((v) => !v)}>
                {terminalMode ? 'Обычный вывод команд' : 'Терминальный вывод (xterm.js)'}
              </button>
              {terminalMode ? (
                <Suspense fallback={<p>Открываем терминальный вывод…</p>}>
                  <ModelTerminal history={lab.history} />
                </Suspense>
              ) : (
                <>
                  <div
                    ref={terminal}
                    className="atlas-terminal"
                    aria-label="История команд модели"
                    tabIndex={0}
                  >
                    {lab.history.length === 0 ? (
                      <div className="atlas-terminal-intro">
                        <span>DEVOPS PRACTICE / TRAINING SHELL</span>
                        <p>
                          Начни с наблюдения.
                          <br />
                          Выбери команду сверху или введи help.
                        </p>
                        <small>Модель не исполняет произвольный код.</small>
                      </div>
                    ) : (
                      lab.history.map((line, i) => (
                        <div key={i} className="atlas-terminal-entry">
                          <div>
                            <span>learner@model $</span> {line.command}
                          </div>
                          <pre>{line.output}</pre>
                        </div>
                      ))
                    )}
                  </div>
                </>
              )}
              <form
                className="atlas-terminal-input"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(command);
                }}
              >
                <span aria-hidden="true">$</span>
                <input
                  aria-label="Команда учебной модели"
                  value={command}
                  maxLength={300}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder="Введи команду или help"
                  onChange={(e) => setCommand(e.target.value)}
                />
                <button
                  type="submit"
                  aria-label="Выполнить команду в модели"
                  disabled={!command.trim()}
                >
                  ↵
                </button>
              </form>
            </>
          ) : (
            <div className="atlas-config-panel">
              <p>
                Измени настройки учебного сервиса. Применение обновляет только состояние модели.
              </p>
              <div className="atlas-config-grid">
                <label>
                  Порт хоста
                  <input
                    aria-label="Порт хоста"
                    type="number"
                    min={1}
                    max={65535}
                    value={Number.isNaN(draftConfig.hostPort) ? '' : draftConfig.hostPort}
                    onChange={(e) =>
                      setDraftConfig((c) => ({ ...c, hostPort: e.target.valueAsNumber }))
                    }
                  />
                </label>
                <label>
                  Порт назначения
                  <input
                    aria-label="Порт назначения"
                    type="number"
                    min={1}
                    max={65535}
                    value={Number.isNaN(draftConfig.targetPort) ? '' : draftConfig.targetPort}
                    onChange={(e) =>
                      setDraftConfig((c) => ({ ...c, targetPort: e.target.valueAsNumber }))
                    }
                  />
                </label>
                <label className="atlas-config-wide">
                  Адрес процесса внутри контейнера
                  <select
                    value={draftConfig.bind}
                    onChange={(e) =>
                      setDraftConfig((c) => ({ ...c, bind: e.target.value as LabConfig['bind'] }))
                    }
                  >
                    <option value="0.0.0.0">0.0.0.0 — интерфейсы контейнера</option>
                    <option value="127.0.0.1">127.0.0.1 — только loopback контейнера</option>
                  </select>
                </label>
              </div>
              <label className="atlas-checkbox">
                <input
                  type="checkbox"
                  checked={draftConfig.running}
                  onChange={(e) => setDraftConfig((c) => ({ ...c, running: e.target.checked }))}
                />
                Процесс приложения запущен
              </label>
              <div className="atlas-config-note">
                Порт самого процесса: <strong>{APP_PORT}</strong>. Публикация на хосте ограничена
                127.0.0.1.
              </div>
              <pre>{composeText(draftConfig)}</pre>
              {hasDraftChanges && (
                <p className="atlas-caption">
                  Есть неприменённые изменения. Сначала примени их, затем повтори запрос.
                </p>
              )}
              {error && (
                <p className="atlas-form-error" role="alert">
                  {error}
                </p>
              )}
              <Action onClick={apply} icon="check">
                Применить в модели
              </Action>
            </div>
          )}
          <div className="atlas-workbench-bottom">
            <span>
              Записей: {lab.history.length} · проверок: {lab.attempts}
            </span>
            <button
              className="atlas-small-button"
              disabled={tab === 'config' && hasDraftChanges}
              onClick={() => {
                edit(checkLab);
                setShowChecks(true);
              }}
            >
              Проверить решение <Icon name="check" size={16} />
            </button>
          </div>
          {(showChecks || lab.verified) && (
            <div className={`atlas-lab-verdict ${lab.verified ? 'is-success' : ''}`} role="status">
              <h4>
                {lab.verified
                  ? 'Пользовательский путь восстановлен.'
                  : 'Посмотрим, что ещё проверить.'}
              </h4>
              <ul>
                {checks.map((c) => (
                  <li key={c.label}>
                    <span>{c.pass ? '✓' : '○'}</span>
                    {c.label}
                  </li>
                ))}
              </ul>
              {lab.verified && (
                <>
                  <p>
                    {lab.hints
                      ? 'Решено с подсказкой. Вернись к случаю позже и попробуй без неё.'
                      : 'Решение проверено в модели без подсказок.'}
                  </p>
                  <Action
                    onClick={() =>
                      id === 'guided'
                        ? update((s) => ({ ...s, activeCase: 'transfer' }))
                        : navigate('interview')
                    }
                    icon={id === 'guided' ? 'play' : 'mic'}
                  >
                    {id === 'guided' ? 'Попробовать новое условие' : 'Объяснить на интервью'}
                  </Action>
                </>
              )}
            </div>
          )}
        </section>
      </div>
    </>
  );
}
