import { useState } from 'react';
import additionalModels from '../curriculum/models.json';
export function Mechanism({ day }: { day: number }) {
  const [value, setValue] = useState(0);
  const models = [
    {
      title: 'Где выполняется команда?',
      choices: ['Terminal на Mac', 'Shell внутри Linux-контейнера'],
      results: [
        'uname -s → Darwin. Команда обращается к ядру macOS. Само наличие Docker CLI не меняет эту среду.',
        'uname -s → Linux. На Mac этот контейнер работает через Linux VM Docker Desktop, не через собственное ядро контейнера.',
      ],
    },
    {
      title: 'Один путь, разный cwd',
      choices: ['cwd=/work', 'cwd=/work/project'],
      results: [
        'config/app.conf → /work/config/app.conf',
        'config/app.conf → /work/project/config/app.conf',
      ],
    },
    {
      title: 'Что произойдёт со ссылкой?',
      choices: ['Цель config/app.conf существует', 'Цель удалена'],
      results: [
        'Чтение current.conf проходит к config/app.conf. Читаются данные цели, не независимая копия.',
        'Ссылка остаётся указателем на прежний путь. Чтение не находит цель; резервной копии нет.',
      ],
    },
    {
      title: 'Файл уже содержит OLD. stdout содержит NEW.',
      choices: ['Оператор >', 'Оператор >>'],
      results: [
        'После перенаправления файл содержит только NEW. Прежнее содержимое заменено.',
        'После перенаправления файл содержит OLD, затем NEW. Новый вывод дописан.',
      ],
    },
    {
      title: 'Какой доступ получает обычный файл?',
      choices: ['600', '640', '777'],
      results: [
        'Владелец: читать/писать. Группа и остальные: нет. Исполнение никому не дано.',
        'Владелец: читать/писать. Группа: читать. Остальные: нет. Каталоги пути проверяются отдельно.',
        'Все классы: читать/писать/исполнять. Это шире задачи чтения конфигурации.',
      ],
    },
    {
      title: 'Возможность завершить работу',
      choices: ['SIGTERM', 'SIGKILL'],
      results: [
        'Процесс может обработать сигнал и выполнить уборку. Результат зависит от приложения; дождись и проверь.',
        'Обработчик не вызывается. Программа не может выполнить собственную уборку. Сохранность данных отдельно не доказана.',
      ],
    },
    {
      title: 'Какой вход получает worker при следующем запуске?',
      choices: ['INTERVAL=broken', 'INTERVAL=1'],
      results: [
        'Проверка конфигурации отклоняет значение. Учебный worker пишет ERROR и завершает работу с кодом 2.',
        'Конфигурация проходит проверку. Запущенный worker пишет heartbeat. Сохранение файла без запуска ещё не даёт heartbeat.',
      ],
    },
  ];
  models.push(
    {
      title: 'Какой ресурс ограничен?',
      choices: ['Набор A: байты есть, inode=0', 'Набор B: мало available + OOM'],
      results: [
        'Гипотеза: исчерпаны inode. Свободные GiB не гарантируют создание нового файла. Проверь нужную файловую систему и источник множества файлов.',
        'Гипотеза: давление на память. Проверь лимиты процесса/контейнера и сообщения OOM. Это не причина менять права файлов.',
      ],
    },
    {
      title: 'Существующий файл и запуск по имени',
      choices: ['PATH не включает /work/bin', 'PATH и APP_MODE заданы'],
      results: [
        'Наличие /work/bin/quest-greet не гарантирует поиск имени quest-greet. Явный путь обходит поиск, но не требования программы.',
        'Команда находится и получает APP_MODE=training. Это две отдельные проверки; успешный поиск сам по себе не задаёт APP_MODE.',
      ],
    },
    {
      title: 'Что обнаружит следующая попытка?',
      choices: ['Права 000', 'Права 600, INTERVAL=broken', 'Права 600, INTERVAL=1'],
      results: [
        'Worker не может прочитать конфигурацию: ошибка 3. Сначала проверь identity и путь.',
        'Чтение восстановлено; теперь видно неверное значение: ошибка 2. Нужна следующая узкая правка.',
        'После запуска worker может записать heartbeat. Правильный файл без запуска ещё не доказывает новое действие.',
      ],
    },
  );
  models.push(
    {
      title: 'Процесс и endpoint',
      choices: ['PID существует', 'Есть ответ нужного endpoint'],
      results: [
        'PID подтверждает существование процесса. Нужный адрес, порт и прикладная функция ещё не проверены.',
        'Ожидаемые status и body по адресу клиента подтверждают конкретную функцию, но не все операции сервиса.',
      ],
    },
    {
      title: 'Какая сеть точнее для 10.20.1.9?',
      choices: ['10.20.0.0/16', '10.20.1.0/24'],
      results: [
        'Совпадает, но при наличии совпадающего /24 не самый специфичный выбор простой таблицы.',
        '/24 длиннее /16: в простой таблице выбирается этот совпадающий префикс. Обратный путь проверяется отдельно.',
      ],
    },
    {
      title: 'На каком этапе отказ?',
      choices: ['Имя не разрешается', 'Имя разрешилось, connect timeout'],
      results: [
        'Исследуй resolver, запись и кэш. До проверки соединения с ожидаемым адресом ещё нужно дойти.',
        'Имя уже дало адрес. Теперь проверяй путь, фильтрацию и listener, не меняя запись наугад.',
      ],
    },
    {
      title: 'Команда и HTTP — разные результаты',
      choices: ['curl exit=0, HTTP=404', 'HTTP=200 и нужный JSON'],
      results: [
        'Обычный curl мог успешно перенести HTTP-ошибку. Пользовательский ресурс при этом не найден.',
        'Проверены статус и содержимое конкретного endpoint. Долговременная запись в БД не доказана.',
      ],
    },
    {
      title: 'TLS или HTTP?',
      choices: ['Certificate name mismatch', 'TLS verified, HTTP 403'],
      results: [
        'В этой попытке проверка имени не прошла до обычного HTTP-ответа. Проверь hostname и SAN.',
        'Защищённый канал уже прошёл проверку; исследуй HTTP-доступ и источник 403.',
      ],
    },
    {
      title: 'Прямой и посреднический путь',
      choices: ['App=200, proxy=502', 'App=200, proxy=200'],
      results: [
        'Сравнение локализует дополнительный участок proxy/upstream. Точную причину нужно подтвердить данными.',
        'Проксированный запрос тоже прошёл. Проверь ожидаемое тело, а не только число 200.',
      ],
    },
    {
      title: 'SSH: что проверять дальше?',
      choices: ['Permission denied (publickey)', 'Connect timeout'],
      results: [
        'После handshake исследуй username, выбранный ключ и политику user authentication.',
        'Сначала локализуй соединение: путь, слушатель, фильтрация. Неправильный ключ этим ещё не доказан.',
      ],
    },
    {
      title: 'После исправления proxy',
      choices: ['Private endpoint=401', 'Private endpoint=200 с нужным body'],
      results: [
        'HTTP-обмен работает, но требование доступа не выполнено. Это другой слой по сравнению с 502.',
        'Конкретный клиентский путь проверен. Публичные DNS, TLS, SSH и production-нагрузка остаются за границей lab.',
      ],
    },
  );
  const m = day >= 19 ? additionalModels.find((m) => m.day === day)! : models[day - 1];
  return (
    <section className="week-model" aria-label="Управляемая модель">
      <span className="atlas-eyebrow">ИЗМЕНИ УСЛОВИЕ · МОДЕЛЬ В БРАУЗЕРЕ</span>
      <h3>{m.title}</h3>
      <div className="week-switch">
        {m.choices.map((c, i) => (
          <button key={c} aria-pressed={value === i} onClick={() => setValue(i)}>
            {c}
          </button>
        ))}
      </div>
      <p role="status">{m.results[value]}</p>
      <small>Показывает правило. Реальную команду здесь не выполняет.</small>
    </section>
  );
}
export function WeekDiagram({
  day,
  nodes,
  labels,
  caption,
}: {
  day: number;
  nodes: string[];
  labels: string[];
  caption: string;
}) {
  return (
    <figure className="week-figure">
      <p className="week-figure-hint" lang="ru">
        На узком экране прокрути схему по горизонтали →
      </p>
      <svg viewBox="0 0 600 350" role="img" aria-labelledby={`week-figure-${day}`}>
        <title id={`week-figure-${day}`}>{nodes.join(' · ')}</title>
        <defs>
          <marker
            id={`week-arrow-${day}`}
            markerWidth="8"
            markerHeight="8"
            refX="7"
            refY="4"
            orient="auto"
          >
            <path d="M0,0 L8,4 L0,8" fill="none" stroke="currentColor" />
          </marker>
        </defs>
        {day === 4 ? (
          <>
            {[
              [25, 30, 220, 60],
              [25, 140, 220, 60],
              [335, 85, 240, 60],
              [335, 245, 240, 60],
            ].map(([x, y, w, h], i) => (
              <g key={i}>
                <rect x={x} y={y} width={w} height={h} rx="12" />
                <text x={x + w / 2} y={y + 36} textAnchor="middle">
                  {nodes[i]}
                </text>
              </g>
            ))}
            <path d="M135 90 V140" markerEnd={`url(#week-arrow-${day})`} />
            <path d="M245 164 H280 V115 H335" markerEnd={`url(#week-arrow-${day})`} />
            <path d="M135 200 V275 H335" markerEnd={`url(#week-arrow-${day})`} />
            <text x="160" y="125">
              читает
            </text>
            <text x="285" y="80">
              stdout
            </text>
            <text x="185" y="260">
              stderr
            </text>
          </>
        ) : (
          nodes.map((n, i) => (
            <g key={n}>
              <rect x="85" y={12 + i * 85} width="430" height="52" rx="12" />
              <text x="300" y={45 + i * 85} textAnchor="middle">
                {n}
              </text>
              {i < 3 && (
                <>
                  <path
                    d={`M300 ${64 + i * 85} V${93 + i * 85}`}
                    markerEnd={`url(#week-arrow-${day})`}
                  />
                  <text x="322" y={85 + i * 85}>
                    {labels[i]}
                  </text>
                </>
              )}
            </g>
          ))
        )}
      </svg>
      <figcaption>
        <strong lang="ru">Логика занятия {day}.</strong> {caption}
      </figcaption>
    </figure>
  );
}
