# Сетевая практика: дни 11–18

Комплект работает локально на Mac с уже установленными Node.js (24–26), curl и OpenSSH client. Docker, AWS, sudo, remote login и новые системные разрешения не требуются. Браузерное приложение не имеет доступа к Terminal. Учебные файлы создаются в отдельной временной папке ОС; исходники проекта не меняются. Здесь нет пользовательских данных или настоящих секретов.

## Запустить

Обычный Terminal, корень devops-quest:

```bash
node practice/network/lab.mjs
```

Оставь окно открытым. Оно печатает appUrl, proxyUrl, sessionFile и PID. По умолчанию это HTTP на 127.0.0.1:8091 и proxy на 127.0.0.1:8092. Оба слушателя — только IPv4 loopback. Публичные интерфейсы, DNS и firewall не настраиваются. Остановить свои серверы: Control+C в первом окне.

Если порт занят, не останавливай неизвестные процессы. Выбери свободные динамические порты:

```bash
QUEST_NET_PORT=0 QUEST_PROXY_PORT=0 node practice/network/lab.mjs
```

Тогда в curl примерах замени 8091/8092 фактическими портами из startup. В --resolve также нужно заменить порт. Проверяющие инструменты читают порты из sessionFile автоматически.

## Проверить из второго Terminal

В примерах SESSION_FILE — **placeholder**. Замени его точным путём из startup; для пути с пробелами используй кавычки. Это не имя файла внутри проекта. Пример формы, не существующий путь: `"/temporary/session-folder/session.json"`.

```bash
curl --noproxy '*' -i --max-time 4 http://127.0.0.1:8091/healthz
node practice/network/check.mjs SESSION_FILE 11
node practice/network/check.mjs SESSION_FILE 14
```

11 проверяет живой /healthz и ожидаемый JSON. 14 дополнительно опрашивает /missing (404), /down (503) и POST /items (201). API намеренно не сохраняет элементы в базу; POST демонстрирует формат/статус. Некорректный JSON/name — 400, тело свыше 4 КиБ — 413, неподходящий Content-Type — 415. Учебные данные не содержат PII.

## Proxy: сломать не нужно, начальный случай уже подготовлен

Сначала /healthz напрямую даёт 200, через proxy — 502 upstream_not_configured. Это ограниченный настоящий Node HTTP reverse proxy, не nginx и не балансировка нескольких targets. Он пересылает только GET на собственный app; не служит произвольным forward proxy.

```bash
curl --noproxy '*' -i --max-time 4 http://127.0.0.1:8092/healthz
node practice/network/configure.mjs SESSION_FILE
node practice/network/check.mjs SESSION_FILE 16
node practice/network/check.mjs SESSION_FILE 18
```

configure заменяет config.json только своей временной сессии и устанавливает заранее известный собственный app port. Proxy перечитывает файл для каждого запроса. Другой порт отвергается как invalid_training_config, а не используется для произвольного подключения. Checker 16 сравнивает app и proxy. Checker 18 выполняет новые HTTP-запросы, включая /private без/с header.

/private требует **открытую учебную строку** x-training-key: practice. Это демонстрация прикладного условия, не полноценная production-authentication:

```bash
curl --noproxy '*' -i --max-time 4 \
  -H 'x-training-key: practice' \
  http://127.0.0.1:8092/private
```

Без header — 401, с ним — 200 и private-demo. Проверяется status и ожидаемое body. Не вставляй реальные ключи. Не открывай порт наружу. Для повторения исходного 502 останови lab и запусти новую сессию: предыдущая исправленная конфигурация не сбрасывается тайно.

## DNS override и fixtures

При работающем app временно направь учебное имя на loopback:

```bash
curl --noproxy '*' -i --max-time 4 \
  --resolve api.training.test:8091:127.0.0.1 \
  http://api.training.test:8091/healthz
```

Публичная DNS-запись не создаётся, hosts-файл не меняется. Имя .test зарезервировано для тестирования. Реальные hostname/SNI/TLS-сертификаты этот HTTP-опыт не проверяет.

Дни 12,13,15,17 — явно подготовленные модели/наблюдения:

```bash
node practice/network/fixtures.mjs 12
node practice/network/fixtures.mjs 13
node practice/network/fixtures.mjs 15
node practice/network/fixtures.mjs 17
```

Сначала реши самостоятельно. Затем `--answer` с вариантами из урока покажет PASS/FAIL и объяснение (не семантическую AI-оценку). Fixture не является реальной настройкой маршрутов, DNS, TLS, sshd или AWS. Для SSH можно только прочитать client config через `ssh -F /dev/null -G student@127.0.0.1`: без входа и пользовательского config. Trust store и known_hosts не меняются.

## Границы проверки

Скрипт check.mjs — отдельная реальная проверка живой локальной сессии. Он не выставляет отметку в браузере; перенеси вывод и своё объяснение в заметки. Браузерный тест проверяет выбор ответов, выполнение практики отмечает учащийся. Локальные HTTP-проверки не удостоверяют production TLS, SSH, публичный DNS, нагрузку или профессиональный стаж.

npm test включает реальные loopback HTTP/curl проверки, отказ proxy, исправление, доступ API, ограничение target и миграцию старого прогресса. npm run check также собирает приложение. Сетевые fixtures и имитационные схемы проверяются отдельно. Отчёт — docs/network-foundations.md.

После остановки маленькая временная папка остаётся для заметок. Это не durable backup: ОС может её очистить. Не храни там единственную копию своих ответов; скачай JSON курса из браузера.
