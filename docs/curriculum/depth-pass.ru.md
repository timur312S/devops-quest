# Редакционное углубление дней 58 и 90

12 декабря 2026. Это точечная итерация после выборочного аудита, не заявление
о завершённом научном редактировании всех 90 уроков.

## Изменения

- День 58: state, backend и lock объясняются отдельно; разобрана живая
  конкурирующая операция, отличие lock от ownership, неопределённость после
  failed pipeline и различие bucket хранения state / управляемого bucket.
- День 90: объяснён реальный путь POST к SQLite, различие health и успешной
  записи, rollback и restore; добавлена связь с настоящим локальным capstone.
- `practice/capstone/final-assessment.md`: самостоятельная попытка, новый
  случай с возрастом backup и некорректным входом, артефакты, отдельный разбор,
  rubric и короткая защита на английском.
- Фразы дней 55–64 и 85–90 различаются по функции: уточнить scope, запросить
  evidence, объяснить trade-off, сообщить статус, признать границу проверки.

IDs, номера дней, порядок вопросов и options, правильные answer indices,
ожидаемые поля JSON-моделей и storage не меняются. Модель не выполняет
Terraform/AWS и не является подтверждением локального capstone.

## Проверка дополнений

Веб-проверка официальных источников от 12 декабря 2026:

- [State purpose](https://developer.hashicorp.com/terraform/language/state/purpose): связь ресурса с state.
- [State locking](https://developer.hashicorp.com/terraform/language/state/locking): область блокировки и осторожность при force-unlock.
- [S3 backend](https://developer.hashicorp.com/terraform/language/backend/s3): opt-in use_lockfile, права на .tflock, deprecated DynamoDB locking. Конкретная минимальная версия здесь не заявляется; версия среды проверяется отдельно.
- [force-unlock](https://developer.hashicorp.com/terraform/cli/commands/force-unlock): снимает lock, не изменяет инфраструктуру.
- [SQLite backup](https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.backup): копирование между соединениями.
- [HTTP server](https://docs.python.org/3/library/http.server.html): учебный сервер, не production-реализация.
- [Google SRE](https://sre.google/workbook/implementing-slos/): пользовательская функция как основание проверки.

Статусы 200/201/400/503, поведение release/rollback/restore и отсутствие
записи B в старом backup определены нашим `practice/capstone/app.py`,
а не объявляются универсальным поведением любого сервиса.

## Оставшиеся ограничения

Не создана настоящая Terraform лаборатория с конкурирующими процессами.
State-locking пока объясняется и проверяется моделью. Rubric финала —
самопроверка/проверка в паре, не автоматическая оценка компетенции.
Остальные главы требуют отдельных итераций глубины и проверки на читателях.
