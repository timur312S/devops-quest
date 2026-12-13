# Самостоятельная практика дней 19–90

12 декабря 2026. Добавлены восемь накопительных milestone, 72 отдельных RU/EN
фокуса дня и доступ к инструкциям из `IndependentPractice({ day })`.
Компонент не запускает shell в браузере, не пишет прогресс и не присваивает зачёт.
Каждый день связан со своим вкладом в milestone этапа; это не 72 новых runtime.

| Дни | Milestone | Что действительно проверяется |
| --- | --- | --- |
| 19–28 | git | Реальный Git branch/commit/tree/history; запуск Python отчёта с новыми входами, неверными типами и JSON. |
| 29–34 | data | Реальный SQLite restore, полное сравнение id/amount, migration status, неизменность live и потерянный ID. |
| 35–46 | aws | Сокращённый identity policy contract, решения для заданных запросов, healthy AZ count и ограниченная оценка стоимости. |
| 47–54 | containers | Настоящий loopback HTTP GET/POST и SQLite SELECT в доверенном harness; image/uid/volume — конфигурационный контракт. |
| 55–64 | iac | Разбор delete/replace в сокращённом plan fixture, lock-owner decision, state keys и inventory rendering. |
| 65–72 | delivery | Решение по test/scan/approval/digest ledger, стандартный environment OIDC subject, rollback target и граница данных. |
| 73–84 | kubernetes | Вычисление ready endpoints до/после selector patch, диагностический следующий шаг по event и GitOps source. |
| 85–90 | operations | Реальный отдельный SQLite restore/migration, потерянный заказ, SLI по requests и упрощённый RPO. |

## Авторство и формат

`src/curriculum/depth-extensions.json` содержит 8 описаний этапов с prerequisites,
mission, artifacts, checkScope, transfer и 72 фокуса дня. Русский и английский
присутствуют для всех пользовательских полей. Смена языка не создаёт новый
прогресс. День вне 19–90 возвращает null. Терминальный API:

```sh
python3 practice/independent/lab.py prepare PHASE
python3 practice/independent/lab.py check "CREATED_WORKSPACE"
python3 practice/independent/lab.py reset "CREATED_WORKSPACE"
```

`prepare` создаёт новую папку с seed, наблюдениями и неполными артефактами.
`check` регенерирует исходные наблюдения из seed, сравнивает input, проверяет
результат независимо от notes и сохраняет `check-result.json`. Неправильный
артефакт не засчитывается за счёт отметки «понял». `reset` принимает только
помеченного прямого потомка выделенного workspaces, отвергает symlinks, создаёт
новый seed и удаляет только прежний случай. Сохраняемые evidence нужно скопировать
вне него до reset. Случайный seed по умолчанию; фиксированный — для воспроизведения.
Это не защищённый экзаменационный grader и не попытка скрыть проверяющий код.

Доступный отдельно `practice/independent/ANSWERS.md` содержит метод разбора после
попытки. Сам rubric прозрачен и одинаково отделён от checker в обоих языках:
причина, независимая проверка, перенос на новые условия и границы опыта; 0/1/2
для «не могу / с подсказкой / самостоятельно с evidence». Свободное объяснение
и профессиональный английский автоматически не оцениваются. Часть ежедневных
фокусов (routing, IAM layers, templates, Kubernetes scheduling) требует анализа,
который нельзя выдавать за пройденную runtime-проверку.

## Проверенные первичные источники

Открыты и сверены 12 декабря 2026. Процедуры и схемы exercises — авторские;
источники подтверждают механизм, а не эффективность учебного метода.

- [Git diff](https://git-scm.com/docs/git-diff): working tree, index и commit сравниваются отдельно.
- [Python sqlite3](https://docs.python.org/3/library/sqlite3.html): локальная БД без отдельного server, SQL и Connection.backup. Именно SQLite исполняется в этих работах.
- [Python http.server](https://docs.python.org/3/library/http.server.html): HTTPServer/ThreadingHTTPServer; модуль учебный, не production server.
- [AWS IAM policy elements](https://docs.aws.amazon.com/IAM/latest/UserGuide/reference_policies_elements.html): Action/Resource/Effect и границы корректного policy document. Наш single-Allow contract не оценивает полный effective access.
- [Dockerfile reference](https://docs.docker.com/reference/dockerfile/): FROM/USER/CMD/EXPOSE и различие image/runtime. Runtime Docker в расширении не исполняется.
- [Terraform JSON format](https://developer.hashicorp.com/terraform/internals/json-format): resource_changes/address/change/actions. Fixture намеренно содержит лишь подмножество; не заявляется полноценный terraform show файл.
- [GitHub Actions OIDC](https://docs.github.com/en/actions/concepts/security/openid-connect): обмен short-lived tokens и доверие cloud provider. Реального обмена токенов здесь нет.
- [Kubernetes Deployments](https://kubernetes.io/docs/concepts/workloads/controllers/deployment/): selector/template и желаемое состояние. Fixture не заменяет API server/reconciliation.

## Верификация

`node --test tests/independent-practice.test.mjs` прошёл: 2 теста, 0 отказов.
Внутри проверены 16 настоящих хороших решений (8 этапов × 2 seed), отказы всех
16 starters, повреждённые данные/ответы, подмена input, утечка секрета в старом
Git commit даже после удаления, reset вне workspace, symlink, unmarked directory,
сохранность соседнего случая и внешнего sentinel. Новые seeds меняют данные,
release gates, состояние readiness/selector и event reason. Проверка не вызывает
облачные API и не устанавливает пакеты.

Среда проверки: Python 3.15.2, Git 2.56.1, Node 26.13.0. CLI рассчитан на Python
3.10+; отдельной проверки на всех версиях не проводилось. Полный `tsc --noEmit`
на момент проверки блокировался отсутствующими `src/locales/{book,foundations,
vocabulary,course}.en.json` и связанными существующими implicit-any ошибками;
ошибок нового IndependentPractice.tsx не было. Build в этой подзадаче не запускался.

## Границы

Нет настоящих AWS deployments, Terraform/Ansible runtime, workflow runner,
Docker build/Compose, Kubernetes scheduler, probes, EndpointSlice controller или
GitOps controller. HTTP harness реален, но его исполняет доверенный checker;
ученик изменяет контракт, не реализует server. uid/persistence-after-recreate
оцениваются только по контракту, не как исполненные свойства контейнера.
SQLite не подтверждает PostgreSQL recovery. RPO упрощён до backup age; RTO не
измеряется. Git checker запускает доверенный код ученика локально с timeout и
не является security sandbox. Эти ограничения показаны также в UI/README.
