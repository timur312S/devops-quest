export type CoachLocale = 'ru' | 'en';
type Pair = { ru: string; en: string };
export type ErrorTopic =
  | 'files'
  | 'permissions'
  | 'process'
  | 'network'
  | 'dns'
  | 'http'
  | 'tls'
  | 'git'
  | 'automation'
  | 'data'
  | 'identity'
  | 'container'
  | 'state'
  | 'delivery'
  | 'kubernetes'
  | 'recovery'
  | 'general';
const hints: Record<ErrorTopic, { idea: Pair; check: Pair }> = {
  files: {
    idea: {
      ru: 'Файл — это сохранённые данные. Процесс — программа, которая сейчас работает. Наличие одного не подтверждает другое.',
      en: 'A file is saved data. A process is a program running now. The presence of one does not prove the other.',
    },
    check: {
      ru: 'Отдельно проверь файл и отдельно — запущенную программу. Назови, какое наблюдение отвечает на вопрос.',
      en: 'Check the file separately from the running program. Name the observation that answers the question.',
    },
  },
  permissions: {
    idea: {
      ru: 'Пользователь может видеть объект, но не иметь права выполнить нужное действие.',
      en: 'A user may see an object without having permission to perform the required action.',
    },
    check: {
      ru: 'Назови пользователя, объект и действие. Проверь именно эту комбинацию, а не просто наличие объекта.',
      en: 'Name the user, object and action. Check that exact combination, not only the presence of the object.',
    },
  },
  process: {
    idea: {
      ru: '«Запущено» и «работает правильно» — разные результаты. Программа может работать, но не отвечать на нужный запрос.',
      en: 'Running and working correctly are different results. A program can run without answering the required request.',
    },
    check: {
      ru: 'Сравни состояние процесса с результатом нужной операции: запросом, записью или чтением.',
      en: 'Compare the process state with the result of the required operation: a request, write or read.',
    },
  },
  network: {
    idea: {
      ru: 'Запрос должен дойти до нужного адреса и порта, а ответ — вернуться. Один успешный участок не проверяет весь путь.',
      en: 'A request must reach the correct address and port, and the response must return. One working step does not verify the whole path.',
    },
    check: {
      ru: 'Проверь по порядку: адрес → соединение → ответ приложения. Остановись на первом неподтверждённом шаге.',
      en: 'Check in order: address → connection → application response. Stop at the first unverified step.',
    },
  },
  dns: {
    idea: {
      ru: 'DNS помогает найти адрес по имени. Правильный адрес ещё не означает, что приложение доступно.',
      en: 'DNS helps find an address from a name. A correct address does not yet mean the application is reachable.',
    },
    check: {
      ru: 'Сначала сравни имя и полученный адрес, затем отдельно проверь соединение и ответ приложения.',
      en: 'First compare the name and returned address, then check the connection and application response separately.',
    },
  },
  http: {
    idea: {
      ru: 'Статус запроса относится к конкретной операции. Успешная проверка health не подтверждает, что запись данных тоже работает.',
      en: 'A response status applies to a particular operation. A successful health check does not prove that writing data also works.',
    },
    check: {
      ru: 'Повтори именно тот запрос, который нужен пользователю. Сопоставь статус, тело ответа и фактический результат.',
      en: 'Repeat the exact request the user needs. Compare the status, response body and actual result.',
    },
  },
  tls: {
    idea: {
      ru: 'Соединение и доверие к сертификату проверяются отдельно. Доступный порт ещё не подтверждает подлинность сервера.',
      en: 'The connection and certificate trust are separate checks. An open port does not prove the server identity.',
    },
    check: {
      ru: 'Проверь имя сервера, срок сертификата и доверенную цепочку. Не отключай проверку, чтобы скрыть ошибку.',
      en: 'Check the server name, certificate dates and trusted chain. Do not turn off verification to hide an error.',
    },
  },
  git: {
    idea: {
      ru: 'Изменённый файл, staged-изменение, commit и отправка в remote — разные шаги.',
      en: 'A changed file, a staged change, a commit and a remote push are different steps.',
    },
    check: {
      ru: 'Назови, на каком шаге находится изменение. Сравни working tree, index и нужный commit.',
      en: 'Name the step the change has reached. Compare the working tree, index and intended commit.',
    },
  },
  automation: {
    idea: {
      ru: 'Автоматизация выполняет заданное правило. Если входные данные или условие неверны, быстрый запуск не сделает результат правильным.',
      en: 'Automation follows a rule. If the input or condition is wrong, a fast run will not make the result correct.',
    },
    check: {
      ru: 'Возьми один маленький вход. Предскажи результат, выполни проверку и сравни ожидание с наблюдением.',
      en: 'Use one small input. Predict the result, run the check and compare the expectation with the observation.',
    },
  },
  data: {
    idea: {
      ru: 'Работающий сервер и сохранённые данные — разные вещи. Перезапуск приложения сам по себе не возвращает потерянные записи.',
      en: 'A running server and preserved data are different things. Restarting an application alone does not recover lost records.',
    },
    check: {
      ru: 'Проверь конкретную запись и момент резервной копии. Отдельно проверь приложение после восстановления.',
      en: 'Check a specific record and the backup time. Verify the application separately after recovery.',
    },
  },
  identity: {
    idea: {
      ru: 'Важно, кто именно выполняет действие. Runner, node и приложение могут использовать разные права.',
      en: 'Who performs the action matters. A runner, node and application can use different permissions.',
    },
    check: {
      ru: 'Составь короткую цепочку: исполнитель → действие → ресурс. Проверяй права нужного исполнителя.',
      en: 'Write a short chain: actor → action → resource. Check permissions for the correct actor.',
    },
  },
  container: {
    idea: {
      ru: 'Образ — подготовленный пакет. Контейнер — его запущенный экземпляр. Собранный образ ещё не доказывает, что приложение отвечает.',
      en: 'An image is a prepared package. A container is a running instance. A built image does not yet prove the application responds.',
    },
    check: {
      ru: 'Проверь выбранный image, процесс, порт и реальный запрос — как отдельные результаты.',
      en: 'Check the selected image, process, port and real request as separate results.',
    },
  },
  state: {
    idea: {
      ru: 'Описание желаемого состояния, запись Terraform state и реальный ресурс — не одно и то же.',
      en: 'The desired configuration, Terraform state record and actual resource are not the same thing.',
    },
    check: {
      ru: 'Сначала уточни backend и текущую операцию. Сравни план с ресурсом; не снимай чужую активную блокировку.',
      en: 'First identify the backend and current operation. Compare the plan with the resource; do not remove another active operation’s lock.',
    },
  },
  delivery: {
    idea: {
      ru: 'Успешная сборка создаёт артефакт. Для обновления приложения среда должна выбрать и запустить именно эту версию.',
      en: 'A successful build creates an artifact. To update the application, the environment must select and run that exact version.',
    },
    check: {
      ru: 'Сравни commit, image digest, конфигурацию среды и версию в работающем приложении.',
      en: 'Compare the commit, image digest, environment configuration and running application version.',
    },
  },
  kubernetes: {
    idea: {
      ru: 'Deployment описывает желаемое состояние. Сам факт его наличия не означает, что Pods готовы и Service может направить к ним запрос.',
      en: 'A Deployment describes desired state. Its presence alone does not mean the Pods are ready or a Service can send them requests.',
    },
    check: {
      ru: 'Проверь события Pod, готовность, selector и доступные endpoints. Это разные этапы.',
      en: 'Check Pod events, readiness, selectors and available endpoints. These are different steps.',
    },
  },
  recovery: {
    idea: {
      ru: 'Вернуть версию приложения и восстановить данные — разные действия. Проверять нужно пользовательскую операцию и нужные записи.',
      en: 'Rolling back an application version and restoring data are separate actions. Verify the user operation and required records.',
    },
    check: {
      ru: 'Укажи, что восстанавливаешь и из какого момента. Проверь чтение и новую запись, а не только статус процесса.',
      en: 'State what you are recovering and from what point in time. Check reading and a new write, not only the process status.',
    },
  },
  general: {
    idea: {
      ru: 'Отдели то, что уже наблюдал, от того, что пока только предполагаешь. Для вывода нужна подходящая проверка.',
      en: 'Separate what you observed from what you only assume. A conclusion needs an appropriate check.',
    },
    check: {
      ru: 'Перечитай условие. Назови один факт, одну гипотезу и проверку, которая отличит её от другой причины.',
      en: 'Read the conditions again. Name one fact, one hypothesis and a check that distinguishes it from another cause.',
    },
  },
};
export function errorTopic(day: number, prompt = ''): ErrorTopic {
  const q = prompt.toLowerCase();
  const rules: [RegExp, ErrorTopic][] = [
    [/dns|hostname|домен|имени хоста/, 'dns'],
    [/tls|сертификат|certificate/, 'tls'],
    [/http|health|status code|503|502/, 'http'],
    [/iam|identity|principal|irsa|исполнител|право.*aws/, 'identity'],
    [/\bstate\b|\blocking\b|\bbackend\b|блокировк/, 'state'],
    [/\bgit\b|\bcommit\b|\bstaged\b|ветк/, 'git'],
    [/permission|sudo|chmod|доступ.*файл|права.*файл/, 'permissions'],
    [/файл.*процесс|file.*process|kernel|ядро/, 'files'],
    [/\bpods?\b|\bhpa\b|\breadiness\b|\bendpoints?\b|\bselector\b/, 'kubernetes'],
    [/backup|restore|rollback|восстанов|резервн/, 'recovery'],
  ];
  for (const [match, topic] of rules) if (match.test(q)) return topic;
  // Unknown wording gets neutral guidance: a phase alone cannot identify a misconception.
  if (prompt.trim()) return 'general';
  if (day < 1 || day > 90) return 'general';
  if (day === 1 || day === 2 || day === 3) return 'files';
  if (day === 5) return 'permissions';
  if (day <= 10) return 'process';
  if (day <= 18) return 'network';
  if (day <= 21) return 'git';
  if (day <= 28) return 'automation';
  if (day <= 34) return 'data';
  if (day <= 46) return 'identity';
  if (day <= 54) return 'container';
  if (day <= 64) return 'state';
  if (day <= 72) return 'delivery';
  if (day <= 84) return 'kubernetes';
  return 'recovery';
}
export function simpleErrorHint(day: number, prompt: string, locale: CoachLocale) {
  const topic = errorTopic(day, prompt),
    hint = hints[topic];
  return { topic, idea: hint.idea[locale], check: hint.check[locale] };
}
export function configurationIssue(raw: string): 'syntax' | 'object' | 'size' | 'conditions' {
  if (raw.length > 12000) return 'size';
  try {
    const value: unknown = JSON.parse(raw);
    return value === null || typeof value !== 'object' || Array.isArray(value)
      ? 'object'
      : 'conditions';
  } catch {
    return 'syntax';
  }
}
