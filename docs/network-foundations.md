# Linux и сети: редакция 0.5

## Реализованный объём

В новом курсе 18 готовых по содержанию занятий: Linux 1–10 и сети 11–18. Всего 90 проверочных вопросов, 108 карточек терминов в контексте (часть слов повторяется по темам), английские вопросы/переводы/образцы/уточнения, практические задания и ответы отдельно. Блоки переключаются в одной платформе. Остальные 72 дня — outline, не готовые занятия.

Сетевой блок: sockets/TCP/UDP, CIDR/routes, DNS, HTTP/API, TLS, reverse proxy, SSH, итоговый путь запроса. Схемы описывают конкретные отношения; подписи указывают границы. Браузерные модели не выполняют реальные команды.

## Два режима практики

Реальное выполнение без Docker: practice/network/lab.mjs запускает два Node HTTP listener на IPv4 loopback: app и ограниченный reverse proxy. Начальная конфигурация proxy намеренно не выбрана (502). configure.mjs меняет только конфигурацию собственной временной сессии на её app port. check.mjs выполняет новые HTTP-запросы и проверяет status/body, включая 401/200 для открытого учебного заголовка. Это не полноценная auth-система, nginx, ALB или база данных.

Дни 12/13/15/17 дополнительно используют явно обозначенные fixtures: маршруты, DNS-наблюдения, TLS verification vs HTTP, стадии SSH. Они не развёртывают DNS, TLS или sshd. Реально проверены curl --resolve с именем .test на loopback и чтение SSH client config через -F /dev/null -G; удалённого входа нет. Ни trust store, ни routes/firewall, ни known_hosts не меняются. TLS server/сертификаты не создавались.

Linux Docker-комплект дней 1–10 остаётся отдельным. Предыдущий запрет доступа к docker.sock не обходился; image build/run по-прежнему не подтверждены. Новый HTTP-lab не зависит от этого блокера. AWS не менялся.

## Совместимость

Ключ devops-quest.week-one.v1 и прежние file paths сохранены ради переноса. Импорт корректных 7/10-day записей добавляет пустые дни до 18, сохраняя ответы, заметки и review history. ID L001…L018. Экспорт: devops-quest-course-progress.json. Ограничение файла увеличено до 1 МБ с учётом дополнительных текстов; формат валидируется. Прежние JSON продолжают приниматься. Atlas и legacy library не мигрируются.

Выполнение практики в browser UI остаётся самоотметкой учащегося. CLI checker — отдельное наблюдение, без скрытой записи в browser storage. Английский разбирается по явным критериям/образцам без AI grading. Число завершённых маршрутов не является профессиональным уровнем.

## Фактически выполнено

- 33 tests прошли без пропусков: прежние 28 и пять новых HTTP/proxy/fixture/migration tests.
- Настоящие loopback requests: 200 health, 404 missing, 503 app response, 201 JSON POST, 400 invalid JSON, 413 oversized input, 415 content type, 405 method; proxy 502 → configure → 200; private 401 без header / 200 с ним. Неожиданный upstream target отвергается, внешних подключений proxy не делает. Symlink session-root отвергается.
- Реальный curl --resolve с api.training.test на loopback, с --noproxy, без публичного DNS. Реальное чтение ssh -G без пользовательского config и без remote login.
- Отдельный CLI smoke прошёл весь пользовательский запуск: start с динамическими портами → checker 11/14 → ожидаемый FAIL checker 16 → configure → checker 18 PASS. Собственный lab остановлен TERM.
- TypeScript strict, production build, Prettier, Node syntax и git diff --check. HTTP APIs используют встроенные Node modules, без новых npm dependencies.
- Browser: сохранена прежняя QA-заметка дня 1; переключение блоков; открыты все модели 11–18; тест дня 18, английский черновик/образец, review и reload. JSON скачан, восстановлен, отмена вернула прежний день. Console error/warn не обнаружены.
- Mobile 390×844: модель proxy читается, document scrollWidth не превышает viewport; viewport override сброшен. Formal accessibility audit и независимое usability-исследование не проводились.

## Источники

Открыты первичные официальные документы RFC TCP/UDP/CIDR/Special-Use Names, MDN HTTP/domain names/TLS, nginx proxy module, OpenSSH ssh, curl manual и Node HTTP API. Они используются для проверки понятий и границ, без копирования готовых глав/цитат. Внешняя независимая рецензия отсутствует.

- https://www.rfc-editor.org/rfc/rfc9293
- https://www.rfc-editor.org/rfc/rfc768
- https://www.rfc-editor.org/rfc/rfc4632
- https://www.rfc-editor.org/rfc/rfc6761
- https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/Overview
- https://developer.mozilla.org/en-US/docs/Learn_web_development/Howto/Web_mechanics/What_is_a_domain_name
- https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security
- https://nginx.org/en/docs/http/ngx_http_proxy_module.html
- https://man.openbsd.org/ssh
- https://curl.se/docs/manpage.html
- https://nodejs.org/api/http.html

Полный lab runbook: practice/network/README_RU.md. Предыдущие отчёты: docs/linux-foundations.md и docs/week-one.md. Список поддерживаемых практических условий ограничен этими материалами; готовность к production, полный сетевой стек и 90 завершённых дней не заявляются.
