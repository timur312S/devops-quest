import { useLocale } from '../i18n';
import { localizeModelText } from '../learning/screen-locale';
import { useLearningText } from '../learning/screen-locale';
import { useState, useRef, useEffect, useMemo, lazy, Suspense } from 'react';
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
  const tr = useLearningText();
  const { locale } = useLocale();
  const modelText = (text: string) => localizeModelText(locale, text);
  const id = state.activeCase,
    lab = state.labs[id];
  const terminalHistory = useMemo(
    () =>
      lab.history.map((line) => ({
        ...line,
        command: localizeModelText(locale, line.command),
        output: localizeModelText(locale, line.output),
      })),
    [lab.history, locale],
  );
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
          tr('Сравни наблюдения: запущен ли сервис и какой адрес указан в его журнале?'),
          tr('Сопоставь порт назначения в compose.yaml с портом, который слушает процесс.'),
          tr(
            'Процесс слушает 5000. Направь порт хоста 8080 на порт контейнера 5000, примени настройку и повтори HTTP-запрос.',
          ),
        ]
      : [
          tr('Порты уже совпадают. Найди, на каком адресе внутри контейнера слушает процесс.'),
          tr(
            '127.0.0.1 внутри контейнера — его собственный loopback. Соединение через опубликованный порт приходит с другого интерфейса.',
          ),
          tr(
            'Измени адрес приложения на 0.0.0.0 внутри контейнера. Публикация хоста при этом остаётся ограничена 127.0.0.1. Примени и проверь HTTP-запрос.',
          ),
        ];
  const checks = labChecks(lab);
  const hasDraftChanges = JSON.stringify(draftConfig) !== JSON.stringify(lab.config);
  return (
    <>
      <div className="atlas-page-heading">
        <div>
          <span className="atlas-eyebrow">{tr('ПОНЯТЬ ЧЕРЕЗ ДЕЙСТВИЕ')}</span>
          <h2>{tr('Найди причину. Проверь решение.')}</h2>
          <p>{tr('Наблюдение → гипотеза → изменение → новый запрос.')}</p>
        </div>
        <Tag tone="sand">{tr('Симуляция в браузере')}</Tag>
      </div>
      <div className="atlas-case-switch" role="group" aria-label={tr('Учебный случай')}>
        <button
          aria-pressed={id === 'guided'}
          onClick={() => update((s) => ({ ...s, activeCase: 'guided' }))}
        >
          {tr('01 · Первое расследование') + ' '}
          {state.labs.guided.verified && '✓'}
        </button>
        <button
          aria-pressed={id === 'transfer'}
          onClick={() => update((s) => ({ ...s, activeCase: 'transfer' }))}
        >
          {tr('02 · Новое условие') + ' '}
          {state.labs.transfer.verified && '✓'}
        </button>
      </div>
      <div className="atlas-lab-layout">
        <section className="atlas-lab-brief">
          <span className="atlas-eyebrow">
            {tr('ЗАДАЧА') + ' '}
            {id === 'guided' ? '01' : '02'}
          </span>
          <h3>
            {id === 'guided' ? tr('Running, но не отвечает.') : tr('Порты совпадают. А сайт?')}
          </h3>
          <p>
            {id === 'guided'
              ? tr(
                  'Разработчик запустил контейнер. При обращении к http://localhost:8080/healthz ответа нет. Выясни причину и восстанови доступ.',
                )
              : tr(
                  'После другого изменения порт назначения уже верный. Но тот же запрос снова не проходит. Проверь новое объяснение, не повторяя прежнее исправление автоматически.',
                )}
          </p>
          <a className="atlas-workbench-jump" href="#atlas-workbench">
            {tr('Перейти к рабочей среде ↓')}
          </a>
          <div className="atlas-goal">
            <Icon name="target" size={20} />
            <div>
              <strong>{tr('Критерий результата')}</strong>
              <p>
                {tr(
                  'Запрос к порту хоста 8080 получает HTTP 200 и ожидаемый JSON. Перед выводом получи диагностические данные.',
                )}
              </p>
            </div>
          </div>
          <p className="atlas-caption">
            {tr(
              'Среда — детерминированная учебная модель. Команды не запускаются на Mac и не обращаются к реальному Docker или AWS. Вывод упрощён.',
            )}
          </p>
          <details className="atlas-lab-help">
            <summary>{tr('Что означают команды?')}</summary>
            <dl>
              <dt>docker compose ps</dt>
              <dd>{tr('Статус сервиса и опубликованные порты.')}</dd>
              <dt>docker compose logs web</dt>
              <dd>{tr('Журнал процесса приложения.')}</dd>
              <dt>cat compose.yaml</dt>
              <dd>{tr('Текущая конфигурация модели.')}</dd>
              <dt>ss -lnt</dt>
              <dd>{tr('Слушающие TCP-сокеты внутри учебного контейнера.')}</dd>
              <dt>curl -i …/healthz</dt>
              <dd>{tr('Запрос с хоста и HTTP-ответ модели.')}</dd>
            </dl>
          </details>
          <button
            className="atlas-hint-button"
            disabled={lab.hints === 3}
            onClick={() => edit((l) => ({ ...l, hints: Math.min(3, l.hints + 1) }))}
          >
            <Icon name="spark" size={18} />
            {lab.hints ? tr('Ещё подсказка') : tr('Нужен ориентир')}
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
                {tr('Начать этот случай заново')}
              </button>
            ) : (
              <div>
                <p>{tr('Сбросить только этот случай? Его команды и результат будут очищены.')}</p>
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
                  {tr('Сбросить случай')}
                </button>
                <button className="atlas-inline-link" onClick={() => setResetOpen(false)}>
                  {tr('Отмена')}
                </button>
              </div>
            )}
          </div>
        </section>
        <section
          className="atlas-workbench"
          id="atlas-workbench"
          aria-label={tr('Рабочая среда модели')}
        >
          <div className="atlas-workbench-top">
            <div className="atlas-window-dots" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <span>training-web / sandbox</span>
            <span>
              <i className="atlas-status-dot" />
              {tr('Браузерная модель')}
            </span>
          </div>
          <div className="atlas-workbench-tabs">
            <button aria-pressed={tab === 'terminal'} onClick={() => setTab('terminal')}>
              <Icon name="terminal" size={17} />
              {tr('Терминал модели')}
            </button>
            <button
              aria-pressed={tab === 'config'}
              onClick={() => {
                setDraftConfig(lab.config);
                setTab('config');
              }}
            >
              <Icon name="settings" size={17} />
              {tr('Настройки сервиса')}
            </button>
          </div>
          {tab === 'terminal' ? (
            <>
              <div className="atlas-command-shortcuts" aria-label={tr('Команды исследования')}>
                {commands.map((c) => (
                  <button key={c} title={c} onClick={() => run(c)}>
                    {c.startsWith('curl')
                      ? tr('HTTP-запрос')
                      : c === 'ss -lnt'
                        ? tr('Сокеты')
                        : c === 'cat compose.yaml'
                          ? tr('Файл Compose')
                          : c.endsWith('ps')
                            ? tr('Статус')
                            : tr('Журнал')}
                  </button>
                ))}
              </div>
              <button className="atlas-inline-link" onClick={() => setTerminalMode((v) => !v)}>
                {terminalMode ? tr('Обычный вывод команд') : tr('Терминальный вывод (xterm.js)')}
              </button>
              {terminalMode ? (
                <Suspense fallback={<p>{tr('Открываем терминальный вывод…')}</p>}>
                  <ModelTerminal history={terminalHistory} />
                </Suspense>
              ) : (
                <>
                  <div
                    ref={terminal}
                    className="atlas-terminal"
                    aria-label={tr('История команд модели')}
                    tabIndex={0}
                  >
                    {lab.history.length === 0 ? (
                      <div className="atlas-terminal-intro">
                        <span>DEVOPS PRACTICE / TRAINING SHELL</span>
                        <p>
                          {tr('Начни с наблюдения.')}
                          <br />
                          {tr('Выбери команду сверху или введи help.')}
                        </p>
                        <small>{tr('Модель не исполняет произвольный код.')}</small>
                      </div>
                    ) : (
                      lab.history.map((line, i) => (
                        <div key={i} className="atlas-terminal-entry">
                          <div>
                            <span>learner@model $</span> {modelText(line.command)}
                          </div>
                          <pre>{modelText(line.output)}</pre>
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
                  aria-label={tr('Команда учебной модели')}
                  value={command}
                  maxLength={300}
                  spellCheck={false}
                  autoComplete="off"
                  placeholder={tr('Введи команду или help')}
                  onChange={(e) => setCommand(e.target.value)}
                />
                <button
                  type="submit"
                  aria-label={tr('Выполнить команду в модели')}
                  disabled={!command.trim()}
                >
                  ↵
                </button>
              </form>
            </>
          ) : (
            <div className="atlas-config-panel">
              <p>
                {tr(
                  'Измени настройки учебного сервиса. Применение обновляет только состояние модели.',
                )}
              </p>
              <div className="atlas-config-grid">
                <label>
                  {tr('Порт хоста')}
                  <input
                    aria-label={tr('Порт хоста')}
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
                  {tr('Порт назначения')}
                  <input
                    aria-label={tr('Порт назначения')}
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
                  {tr('Адрес процесса внутри контейнера')}
                  <select
                    value={draftConfig.bind}
                    onChange={(e) =>
                      setDraftConfig((c) => ({ ...c, bind: e.target.value as LabConfig['bind'] }))
                    }
                  >
                    <option value="0.0.0.0">{tr('0.0.0.0 — интерфейсы контейнера')}</option>
                    <option value="127.0.0.1">
                      {tr('127.0.0.1 — только loopback контейнера')}
                    </option>
                  </select>
                </label>
              </div>
              <label className="atlas-checkbox">
                <input
                  type="checkbox"
                  checked={draftConfig.running}
                  onChange={(e) => setDraftConfig((c) => ({ ...c, running: e.target.checked }))}
                />
                {tr('Процесс приложения запущен')}
              </label>
              <div className="atlas-config-note">
                {tr('Порт самого процесса:') + ' '}
                <strong>{APP_PORT}</strong>
                {tr('. Публикация на хосте ограничена 127.0.0.1.')}
              </div>
              <pre>{composeText(draftConfig)}</pre>
              {hasDraftChanges && (
                <p className="atlas-caption">
                  {tr('Есть неприменённые изменения. Сначала примени их, затем повтори запрос.')}
                </p>
              )}
              {error && (
                <p className="atlas-form-error" role="alert">
                  {modelText(error)}
                </p>
              )}
              <Action onClick={apply} icon="check">
                {tr('Применить в модели')}
              </Action>
            </div>
          )}
          <div className="atlas-workbench-bottom">
            <span>
              {tr('Записей:') + ' '}
              {lab.history.length}
              {' ' + tr('· проверок:') + ' '}
              {lab.attempts}
            </span>
            <button
              className="atlas-small-button"
              disabled={tab === 'config' && hasDraftChanges}
              onClick={() => {
                edit(checkLab);
                setShowChecks(true);
              }}
            >
              {tr('Проверить решение') + ' '}
              <Icon name="check" size={16} />
            </button>
          </div>
          {(showChecks || lab.verified) && (
            <div className={`atlas-lab-verdict ${lab.verified ? 'is-success' : ''}`} role="status">
              <h4>
                {lab.verified
                  ? tr('Пользовательский путь восстановлен.')
                  : tr('Посмотрим, что ещё проверить.')}
              </h4>
              <ul>
                {checks.map((c) => (
                  <li key={modelText(c.label)}>
                    <span>{c.pass ? '✓' : '○'}</span>
                    {modelText(c.label)}
                  </li>
                ))}
              </ul>
              {lab.verified && (
                <>
                  <p>
                    {lab.hints
                      ? tr('Решено с подсказкой. Вернись к случаю позже и попробуй без неё.')
                      : tr('Решение проверено в модели без подсказок.')}
                  </p>
                  <Action
                    onClick={() =>
                      id === 'guided'
                        ? update((s) => ({ ...s, activeCase: 'transfer' }))
                        : navigate('interview')
                    }
                    icon={id === 'guided' ? 'play' : 'mic'}
                  >
                    {id === 'guided'
                      ? tr('Попробовать новое условие')
                      : tr('Объяснить на интервью')}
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
