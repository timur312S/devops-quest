import { useLearningText } from '../learning/screen-locale';
import { useState } from 'react';
import { getAdditionalModels } from '../learning/content-locale';
import { useLocale } from '../i18n';
export function Mechanism({ day }: { day: number }) {
  const tr = useLearningText();
  const { locale } = useLocale();
  const additionalModels = getAdditionalModels(locale);
  const [value, setValue] = useState(0);
  const models = [
    {
      title: tr('Где выполняется команда?'),
      choices: [tr('Terminal на Mac'), tr('Shell внутри Linux-контейнера')],
      results: [
        tr(
          'uname -s → Darwin. Команда обращается к ядру macOS. Само наличие Docker CLI не меняет эту среду.',
        ),
        tr(
          'uname -s → Linux. На Mac этот контейнер работает через Linux VM Docker Desktop, не через собственное ядро контейнера.',
        ),
      ],
    },
    {
      title: tr('Один путь, разный cwd'),
      choices: ['cwd=/work', 'cwd=/work/project'],
      results: [
        'config/app.conf → /work/config/app.conf',
        'config/app.conf → /work/project/config/app.conf',
      ],
    },
    {
      title: tr('Что произойдёт со ссылкой?'),
      choices: [tr('Цель config/app.conf существует'), tr('Цель удалена')],
      results: [
        tr(
          'Чтение current.conf проходит к config/app.conf. Читаются данные цели, не независимая копия.',
        ),
        tr(
          'Ссылка остаётся указателем на прежний путь. Чтение не находит цель; резервной копии нет.',
        ),
      ],
    },
    {
      title: tr('Файл уже содержит OLD. stdout содержит NEW.'),
      choices: [tr('Оператор >'), tr('Оператор >>')],
      results: [
        tr('После перенаправления файл содержит только NEW. Прежнее содержимое заменено.'),
        tr('После перенаправления файл содержит OLD, затем NEW. Новый вывод дописан.'),
      ],
    },
    {
      title: tr('Какой доступ получает обычный файл?'),
      choices: ['600', '640', '777'],
      results: [
        tr('Владелец: читать/писать. Группа и остальные: нет. Исполнение никому не дано.'),
        tr(
          'Владелец: читать/писать. Группа: читать. Остальные: нет. Каталоги пути проверяются отдельно.',
        ),
        tr('Все классы: читать/писать/исполнять. Это шире задачи чтения конфигурации.'),
      ],
    },
    {
      title: tr('Возможность завершить работу'),
      choices: ['SIGTERM', 'SIGKILL'],
      results: [
        tr(
          'Процесс может обработать сигнал и выполнить уборку. Результат зависит от приложения; дождись и проверь.',
        ),
        tr(
          'Обработчик не вызывается. Программа не может выполнить собственную уборку. Сохранность данных отдельно не доказана.',
        ),
      ],
    },
    {
      title: tr('Какой вход получает worker при следующем запуске?'),
      choices: ['INTERVAL=broken', 'INTERVAL=1'],
      results: [
        tr(
          'Проверка конфигурации отклоняет значение. Учебный worker пишет ERROR и завершает работу с кодом 2.',
        ),
        tr(
          'Конфигурация проходит проверку. Запущенный worker пишет heartbeat. Сохранение файла без запуска ещё не даёт heartbeat.',
        ),
      ],
    },
  ];
  models.push(
    {
      title: tr('Какой ресурс ограничен?'),
      choices: [tr('Набор A: байты есть, inode=0'), tr('Набор B: мало available + OOM')],
      results: [
        tr(
          'Гипотеза: исчерпаны inode. Свободные GiB не гарантируют создание нового файла. Проверь нужную файловую систему и источник множества файлов.',
        ),
        tr(
          'Гипотеза: давление на память. Проверь лимиты процесса/контейнера и сообщения OOM. Это не причина менять права файлов.',
        ),
      ],
    },
    {
      title: tr('Существующий файл и запуск по имени'),
      choices: [tr('PATH не включает /work/bin'), tr('PATH и APP_MODE заданы')],
      results: [
        tr(
          'Наличие /work/bin/quest-greet не гарантирует поиск имени quest-greet. Явный путь обходит поиск, но не требования программы.',
        ),
        tr(
          'Команда находится и получает APP_MODE=training. Это две отдельные проверки; успешный поиск сам по себе не задаёт APP_MODE.',
        ),
      ],
    },
    {
      title: tr('Что обнаружит следующая попытка?'),
      choices: [tr('Права 000'), tr('Права 600, INTERVAL=broken'), tr('Права 600, INTERVAL=1')],
      results: [
        tr('Worker не может прочитать конфигурацию: ошибка 3. Сначала проверь identity и путь.'),
        tr(
          'Чтение восстановлено; теперь видно неверное значение: ошибка 2. Нужна следующая узкая правка.',
        ),
        tr(
          'После запуска worker может записать heartbeat. Правильный файл без запуска ещё не доказывает новое действие.',
        ),
      ],
    },
  );
  models.push(
    {
      title: tr('Процесс и endpoint'),
      choices: [tr('PID существует'), tr('Есть ответ нужного endpoint')],
      results: [
        tr(
          'PID подтверждает существование процесса. Нужный адрес, порт и прикладная функция ещё не проверены.',
        ),
        tr(
          'Ожидаемые status и body по адресу клиента подтверждают конкретную функцию, но не все операции сервиса.',
        ),
      ],
    },
    {
      title: tr('Какая сеть точнее для 10.20.1.9?'),
      choices: ['10.20.0.0/16', '10.20.1.0/24'],
      results: [
        tr(
          'Совпадает, но при наличии совпадающего /24 не самый специфичный выбор простой таблицы.',
        ),
        tr(
          '/24 длиннее /16: в простой таблице выбирается этот совпадающий префикс. Обратный путь проверяется отдельно.',
        ),
      ],
    },
    {
      title: tr('На каком этапе отказ?'),
      choices: [tr('Имя не разрешается'), tr('Имя разрешилось, connect timeout')],
      results: [
        tr(
          'Исследуй resolver, запись и кэш. До проверки соединения с ожидаемым адресом ещё нужно дойти.',
        ),
        tr(
          'Имя уже дало адрес. Теперь проверяй путь, фильтрацию и listener, не меняя запись наугад.',
        ),
      ],
    },
    {
      title: tr('Команда и HTTP — разные результаты'),
      choices: ['curl exit=0, HTTP=404', tr('HTTP=200 и нужный JSON')],
      results: [
        tr(
          'Обычный curl мог успешно перенести HTTP-ошибку. Пользовательский ресурс при этом не найден.',
        ),
        tr(
          'Проверены статус и содержимое конкретного endpoint. Долговременная запись в БД не доказана.',
        ),
      ],
    },
    {
      title: tr('TLS или HTTP?'),
      choices: ['Certificate name mismatch', 'TLS verified, HTTP 403'],
      results: [
        tr(
          'В этой попытке проверка имени не прошла до обычного HTTP-ответа. Проверь hostname и SAN.',
        ),
        tr('Защищённый канал уже прошёл проверку; исследуй HTTP-доступ и источник 403.'),
      ],
    },
    {
      title: tr('Прямой и посреднический путь'),
      choices: ['App=200, proxy=502', 'App=200, proxy=200'],
      results: [
        tr(
          'Сравнение локализует дополнительный участок proxy/upstream. Точную причину нужно подтвердить данными.',
        ),
        tr('Проксированный запрос тоже прошёл. Проверь ожидаемое тело, а не только число 200.'),
      ],
    },
    {
      title: tr('SSH: что проверять дальше?'),
      choices: ['Permission denied (publickey)', 'Connect timeout'],
      results: [
        tr('После handshake исследуй username, выбранный ключ и политику user authentication.'),
        tr(
          'Сначала локализуй соединение: путь, слушатель, фильтрация. Неправильный ключ этим ещё не доказан.',
        ),
      ],
    },
    {
      title: tr('После исправления proxy'),
      choices: ['Private endpoint=401', tr('Private endpoint=200 с нужным body')],
      results: [
        tr(
          'HTTP-обмен работает, но требование доступа не выполнено. Это другой слой по сравнению с 502.',
        ),
        tr(
          'Конкретный клиентский путь проверен. Публичные DNS, TLS, SSH и production-нагрузка остаются за границей lab.',
        ),
      ],
    },
  );
  const m = day >= 19 ? additionalModels.find((m) => m.day === day)! : models[day - 1];
  return (
    <section className="week-model" aria-label={tr('Управляемая модель')}>
      <span className="atlas-eyebrow">{tr('ИЗМЕНИ УСЛОВИЕ · МОДЕЛЬ В БРАУЗЕРЕ')}</span>
      <h3>{m.title}</h3>
      <div className="week-switch">
        {m.choices.map((c, i) => (
          <button key={c} aria-pressed={value === i} onClick={() => setValue(i)}>
            {c}
          </button>
        ))}
      </div>
      <p role="status">{m.results[value]}</p>
      <small>{tr('Показывает правило. Реальную команду здесь не выполняет.')}</small>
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
  const tr = useLearningText();
  const { locale } = useLocale();
  return (
    <figure className="week-figure">
      <p className="week-figure-hint" lang={locale}>
        {tr('На узком экране прокрути схему по горизонтали →')}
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
              {tr('читает')}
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
        <strong lang={locale}>
          {tr('Логика занятия') + ' '}
          {day}.
        </strong>{' '}
        {caption}
      </figcaption>
    </figure>
  );
}
