import { newRoleInterviews, parseRoleInterviews } from './role-interviews.ts';
import type { RoleInterviewsState } from './role-interviews.ts';
export type AtlasView = 'today' | 'lesson' | 'lab' | 'interview';
export type CaseId = 'guided' | 'transfer';
export type BindAddress = '0.0.0.0' | '127.0.0.1';
export type LabConfig = {
  hostPort: number;
  targetPort: number;
  bind: BindAddress;
  running: boolean;
};
export type TerminalLine = { command: string; output: string };
export type InterviewAttempt = {
  mode: 'practice' | 'mock';
  approach: 'ports' | 'restart' | 'network';
  answers: string[];
  usedExample: boolean;
  finishedAt: string;
};
export type LabState = {
  config: LabConfig;
  observed: string[];
  history: TerminalLine[];
  hints: number;
  attempts: number;
  verified: boolean;
};
export type AtlasState = {
  schema: 1;
  roleInterviews?: RoleInterviewsState;
  view: AtlasView;
  motion: boolean;
  lessonStep: number;
  lessonDone: boolean;
  quiz: number[];
  activeCase: CaseId;
  labs: Record<CaseId, LabState>;
  interview: {
    mode: 'practice' | 'mock';
    approach: 'ports' | 'restart' | 'network';
    index: number;
    answers: string[];
    complete: boolean;
    usedExample: boolean;
    history?: InterviewAttempt[];
  };
};
export const MAX_ATLAS_BYTES = 2_000_000;
export const ATLAS_KEY = 'devops-quest.atlas.v1';
export const APP_PORT = 5000;
export function newLab(id: CaseId): LabState {
  return {
    config: {
      hostPort: 8080,
      targetPort: id === 'guided' ? 8000 : 5000,
      bind: id === 'guided' ? '0.0.0.0' : '127.0.0.1',
      running: true,
    },
    observed: [],
    history: [],
    hints: 0,
    attempts: 0,
    verified: false,
  };
}
export function newAtlas(): AtlasState {
  return {
    schema: 1,
    roleInterviews: newRoleInterviews(),
    view: 'today',
    motion: true,
    lessonStep: 0,
    lessonDone: false,
    quiz: [-1, -1],
    activeCase: 'guided',
    labs: { guided: newLab('guided'), transfer: newLab('transfer') },
    interview: {
      mode: 'practice',
      approach: 'ports',
      index: 0,
      answers: ['', '', ''],
      complete: false,
      usedExample: false,
      history: [],
    },
  };
}
export function isValidPort(port: number): boolean {
  return Number.isInteger(port) && port > 0 && port <= 65535;
}
export function requestResult(
  config: LabConfig,
  port = 8080,
): { ok: boolean; reason: string; output: string } {
  if (!config.running)
    return {
      ok: false,
      reason: 'Процесс приложения остановлен.',
      output: 'Connection failed\nМодель: процесс приложения не запущен.',
    };
  if (port !== config.hostPort)
    return {
      ok: false,
      reason: 'Запрос пришёл на неопубликованный порт хоста.',
      output: `Connection failed\nМодель: на порту ${port} нет опубликованного сервиса.`,
    };
  if (config.targetPort !== APP_PORT)
    return {
      ok: false,
      reason: `Docker направляет запрос на ${config.targetPort}, но процесс слушает ${APP_PORT}.`,
      output: `Connection failed\nМодель: на порту контейнера ${config.targetPort} нет слушающего процесса.`,
    };
  if (config.bind !== '0.0.0.0')
    return {
      ok: false,
      reason: 'Процесс слушает только loopback внутри контейнера.',
      output:
        'Connection failed\nМодель: процесс доступен только через 127.0.0.1 внутри контейнера.',
    };
  return {
    ok: true,
    reason: 'Опубликованный порт ведёт к доступному процессу приложения.',
    output:
      'HTTP/1.1 200 OK\nContent-Type: application/json\n\n{"status":"ok","service":"training-web"}',
  };
}
export function composeText(config: LabConfig): string {
  return `services:\n  web:\n    image: training-web:lesson\n    ports:\n      - "127.0.0.1:${config.hostPort}:${config.targetPort}"\n    environment:\n      APP_HOST: "${config.bind}"\n      APP_PORT: "${APP_PORT}"`;
}
export function simulateCommand(
  config: LabConfig,
  raw: string,
): { output: string; observed?: string } {
  const command = raw.trim().replace(/\s+/g, ' ');
  if (command === 'help')
    return {
      output:
        'Учебная модель. Команды не выполняются на компьютере.\n\ndocker compose ps\ndocker compose logs web\ncat compose.yaml\nss -lnt\ncurl -i http://localhost:8080/healthz\n\nss в этой модели показывает сокеты ВНУТРИ контейнера. Настройки меняются в панели «Конфигурация».',
    };
  if (command === 'docker compose ps')
    return {
      observed: 'status',
      output: `NAME          STATUS          PORTS\ntraining-web  ${config.running ? 'Running' : 'Stopped'}         127.0.0.1:${config.hostPort}->${config.targetPort}/tcp\n\nRunning показывает состояние контейнера, а не доступность сайта.`,
    };
  if (command === 'docker compose logs web')
    return {
      observed: 'logs',
      output: config.running
        ? `web | Starting training application\nweb | Listening on http://${config.bind}:${APP_PORT}\nweb | GET /healthz returns status: ok`
        : 'web | Application stopped\nweb | No active listener',
    };
  if (command === 'cat compose.yaml' || command === 'docker compose config')
    return { observed: 'config', output: composeText(config) };
  if (command === 'ss -lnt')
    return {
      observed: 'sockets',
      output: `# Контекст: ВНУТРИ учебного контейнера\nState   Local Address:Port\n${config.running ? `LISTEN  ${config.bind}:${APP_PORT}` : '(нет слушающего процесса)'}`,
    };
  const curl = command.match(
    /^curl(?: -i)? http:\/\/(?:localhost|127\.0\.0\.1):(\d{1,5})\/healthz$/,
  );
  if (curl) {
    const port = Number(curl[1]);
    const result = requestResult(config, port);
    return {
      observed: result.ok && port === 8080 ? 'request-ok' : 'request',
      output: result.output,
    };
  }
  return {
    output:
      'Эта команда не поддерживается моделью. Введи help или выбери команду над терминалом. Произвольные команды и shell-подстановки не исполняются.',
  };
}
export function recordCommand(lab: LabState, command: string): LabState {
  const result = simulateCommand(lab.config, command);
  return {
    ...lab,
    observed: [...new Set([...lab.observed, ...(result.observed ? [result.observed] : [])])],
    history: [...lab.history, { command: command.slice(0, 300), output: result.output }].slice(-30),
  };
}
export function labChecks(lab: LabState): { label: string; pass: boolean }[] {
  return [
    { label: 'Сервис запущен', pass: lab.config.running },
    { label: 'Доступен ожидаемый порт хоста 8080', pass: lab.config.hostPort === 8080 },
    {
      label: 'Порт назначения совпадает с портом процесса',
      pass: lab.config.targetPort === APP_PORT,
    },
    {
      label: 'Приложение принимает соединение с интерфейса контейнера',
      pass: lab.config.bind === '0.0.0.0',
    },
    {
      label: 'Получены диагностические данные',
      pass: lab.observed.some((x) => ['logs', 'config', 'sockets'].includes(x)),
    },
    {
      label: 'После исправления выполнен HTTP-запрос',
      pass: lab.observed.includes('request-ok') && requestResult(lab.config).ok,
    },
  ];
}
export function changeConfig(lab: LabState, config: LabConfig): LabState {
  if (!isValidPort(config.hostPort) || !isValidPort(config.targetPort))
    throw new Error('Порт должен быть целым числом от 1 до 65535.');
  return {
    ...lab,
    config,
    verified: false,
    observed: lab.observed.filter((x) => !x.startsWith('request')),
    history: [
      ...lab.history,
      { command: 'Применена конфигурация модели', output: composeText(config) },
    ].slice(-30),
  };
}
export function checkLab(lab: LabState): LabState {
  return { ...lab, attempts: lab.attempts + 1, verified: labChecks(lab).every((x) => x.pass) };
}
export function restartInterview(
  interview: AtlasState['interview'],
  finishedAt: string,
): AtlasState['interview'] {
  const history = [...(interview.history ?? [])];
  if (interview.complete)
    history.push({
      mode: interview.mode,
      approach: interview.approach,
      answers: [...interview.answers],
      usedExample: interview.usedExample,
      finishedAt,
    });
  return {
    ...interview,
    index: 0,
    answers: ['', '', ''],
    complete: false,
    usedExample: false,
    history: history.slice(-5),
  };
}
export function parseAtlas(raw: string): AtlasState {
  if (raw.length > MAX_ATLAS_BYTES) throw new Error('Слишком большой файл прогресса.');
  const value = JSON.parse(raw) as AtlasState;
  const integer = (v: unknown, min: number, max: number) =>
    typeof v === 'number' && Number.isInteger(v) && v >= min && v <= max;
  if (
    !value ||
    value.schema !== 1 ||
    !['today', 'lesson', 'lab', 'interview'].includes(value.view) ||
    typeof value.motion !== 'boolean' ||
    !integer(value.lessonStep, 0, 3) ||
    typeof value.lessonDone !== 'boolean' ||
    !Array.isArray(value.quiz) ||
    value.quiz.length !== 2 ||
    !value.quiz.every((x) => integer(x, -1, 2)) ||
    !['guided', 'transfer'].includes(value.activeCase)
  )
    throw new Error('Неверный формат прогресса.');
  for (const id of ['guided', 'transfer'] as const) {
    const lab = value.labs?.[id];
    if (
      !lab ||
      !lab.config ||
      !isValidPort(lab.config.hostPort) ||
      !isValidPort(lab.config.targetPort) ||
      !['0.0.0.0', '127.0.0.1'].includes(lab.config.bind) ||
      typeof lab.config.running !== 'boolean' ||
      !Array.isArray(lab.observed) ||
      lab.observed.some(
        (x) => !['status', 'logs', 'config', 'sockets', 'request', 'request-ok'].includes(x),
      ) ||
      !Array.isArray(lab.history) ||
      lab.history.length > 30 ||
      lab.history.some(
        (x) =>
          typeof x.command !== 'string' ||
          x.command.length > 300 ||
          typeof x.output !== 'string' ||
          x.output.length > 4000,
      ) ||
      !integer(lab.hints, 0, 3) ||
      !integer(lab.attempts, 0, 100000) ||
      typeof lab.verified !== 'boolean'
    )
      throw new Error('Неверные данные лаборатории.');
    // A saved flag is never sufficient: reconstruct validity from the actual model.
    lab.verified = lab.verified && labChecks(lab).every((x) => x.pass);
  }
  const interview = value.interview;
  if (
    !interview ||
    !['practice', 'mock'].includes(interview.mode) ||
    !['ports', 'restart', 'network'].includes(interview.approach) ||
    !integer(interview.index, 0, 2) ||
    !Array.isArray(interview.answers) ||
    interview.answers.length !== 3 ||
    interview.answers.some((x) => typeof x !== 'string' || x.length > 4000) ||
    typeof interview.complete !== 'boolean' ||
    typeof interview.usedExample !== 'boolean'
  )
    throw new Error('Неверные данные интервью.');
  interview.history ??= [];
  if (
    !Array.isArray(interview.history) ||
    interview.history.length > 5 ||
    interview.history.some(
      (a) =>
        !a ||
        !['practice', 'mock'].includes(a.mode) ||
        !['ports', 'restart', 'network'].includes(a.approach) ||
        !Array.isArray(a.answers) ||
        a.answers.length !== 3 ||
        a.answers.some((x) => typeof x !== 'string' || x.length > 4000) ||
        typeof a.usedExample !== 'boolean' ||
        typeof a.finishedAt !== 'string' ||
        a.finishedAt.length > 40 ||
        !Number.isFinite(Date.parse(a.finishedAt)),
    )
  )
    throw new Error('Неверный архив интервью.');
  interview.complete = interview.complete && interview.answers.every((x) => x.trim().length > 0);
  value.lessonDone = value.lessonDone && value.quiz[0] === 1 && value.quiz[1] === 2;
  value.roleInterviews = parseRoleInterviews(value.roleInterviews);
  return value;
}
