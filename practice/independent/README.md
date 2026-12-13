# Independent milestones / Самостоятельные milestone

Eight cumulative exercises connect days 19–90. Each day in the application has a
specific contribution. Finish the phase milestone and repeat it with fresh
conditions. A passing checker reports these bounded artifact conditions, not
professional seniority, cloud experience or the quality of your explanation.

Восемь накопительных работ связывают дни 19–90. У каждого дня в приложении свой
вклад. Заверши milestone этапа и повтори его на новых условиях. PASS означает
только проверенные условия артефактов; это не оценка стажа, облачного опыта или
качества свободного объяснения.

## Start / Запуск

Requires Python 3.10+ with sqlite3, Git for the git phase, and loopback sockets
for containers. No package install, Docker, cloud account, credentials, sudo,
external HTTP requests or global Git config are required. The git checker
executes your `repo/report.py` with an 8-second process timeout. **This is not a
security sandbox: run only code you wrote and trust.** No learner program is
executed for the other seven phases.

Нужны Python 3.10+ со sqlite3, Git для этапа git, loopback sockets для containers.
Не нужны установка пакетов, Docker, облако, credentials, sudo, внешний HTTP или
global Git config. Checker git запускает твой `repo/report.py` с timeout 8 секунд.
**Это не security sandbox: запускай только свой доверенный код.** Остальные семь
этапов не запускают программы ученика.

From the repository root / Из корня репозитория:

```sh
python3 practice/independent/lab.py prepare git
# Copy the printed absolute path / скопируй напечатанный абсолютный путь:
python3 practice/independent/lab.py check "WORKSPACE"
python3 practice/independent/lab.py reset "WORKSPACE"
```

Replace `WORKSPACE` with the exact printed path. Always quote paths. Choose a
phase from the table. `prepare` creates a new direct child under
`practice/independent/workspaces`; it never adopts an existing folder.
`--seed 123` on prepare is available for reproducible debugging; omit it for a
fresh attempt. Do not edit `case.json` or `input.json`. Read observations, form a
hypothesis in `notes.md`, then edit the requested artifacts. Starter artifacts
are incomplete. Contract failures return 1, all PASS return 0, environment or
artifact errors return 2. Read the named failed condition; inspect its input and
output, change one hypothesis, then rerun. `check-result.json` records checks and
seed but never certifies independence or explanation quality.

Замени `WORKSPACE` точным напечатанным путём в кавычках. `prepare` создаёт новую
папку только внутри `practice/independent/workspaces`, существующие не принимает.
`--seed 123` нужен для воспроизводимой диагностики, без него вариант новый.
Не меняй `case.json`/`input.json`. Сначала наблюдения и гипотеза в `notes.md`, затем
правка артефактов. Стартовые файлы неполные. Exit 1 — отказ условия, 0 — все PASS,
2 — ошибка среды или артефакта. По названию отказа сравни вход и результат,
измени одну гипотезу и повтори. `check-result.json` фиксирует условия и seed,
но не самостоятельность или качество объяснения.

`reset` validates the marker, rejects symlinks anywhere in the case and accepts
only a direct child of the dedicated workspace root. It removes that case,
including your work, and prints a **new path with a new seed**. Preserve needed
notes/results outside the case first. There is no command to delete arbitrary
paths. To retain work, simply leave the case and prepare another.

`reset` проверяет marker, отвергает symlinks во всей папке и принимает только
прямого потомка выделенного workspace root. Удаляет этот случай вместе с работой,
печатает **новый путь с новым seed**. Сохрани нужные notes/results заранее вне
случая. Команды удаления произвольных путей нет. Для сохранения работы просто
оставь папку и создай другую.

## Contracts / Контракты

All fields below belong to `answers.json` unless a different artifact is named.
Array ordering follows input ordering. JSON booleans are `true`/`false`, not
strings. Unknown extra answer fields are ignored; required fields are checked.

Все поля ниже относятся к `answers.json`, кроме отдельно названных артефактов.
Порядок массивов как во входе. JSON booleans — `true`/`false`, не строки.
Дополнительные поля ответов игнорируются, обязательные проверяются.

| Phase / дни | Mission and artifact contract / Задача и контракт |
| --- | --- |
| `git` 19–28 | Repair `repo/report.py`: stdin JSON list of objects, required `errors` integer ≥0 excluding bool; stdout exactly JSON `{"errors": sum}`. Invalid shape/type/JSON: exit 2 without success stdout. Commit on `repair`, keep `local-secret.txt` out of all history. Only `report.py` belongs in the tree. / Исправь сумму и валидацию, сделай отдельный commit в repair без секрета. |
| `data` 29–34 | Copy `backup.db` into separate `restored.db`, preserve `orders(id,amount)`, add `status`=`restored` for every row. Keep `live.db` intact. `missing_ids`: live IDs absent from restored; `total_amount`: sum restored amounts. / Восстанови и мигрируй отдельную SQLite БД, сравни полные данные. |
| `aws` 35–46 | `policy.json`: Version `2012-10-17`, Statement array containing one `{Effect:"Allow", Action: required.action, Resource: required.resource}` with string values. `allowed_request_ids`: IDs permitted by that minimal identity contract; `healthy_azs`: number of distinct AZs with healthy targets; `compute_usd`: hourly_usd × hours rounded to 2 decimals. / Сузь права и рассчитай доступность и ограниченную стоимость по fixture. |
| `containers` 47–54 | `runtime.json`: `ready_path` checks dependency; `data_path`=`volume/data.db`; `image`=`training/api@` + input image_digest; integer `uid`>0. `survives_recreate`: array containing the durable data path; `docker_executed`: honest boolean. / Выбери readiness, путь данных и identity образа. |
| `iac` 55–64 | `block_addresses`: all addresses whose actions include delete (including replacement); `apply`: whether this training plan is safe to apply; `lock_action`: `wait-for-owner` if owner_running, otherwise `verify-owner-and-state-before-unlock`; `state_keys`: dev then prod; `rendered`: map each inventory host to `listen=<port>`. / Разбери разрушительные изменения и состояние lock, отрендери inventory contract. |
| `delivery` 65–72 | `promote`: all jobs success AND approved AND same build/promotion digest; `release_digest`: build digest if permitted, otherwise null; `oidc_subject`: `repo:<repo>:environment:<environment>`; `rollback_digest`: previous digest; `database_rollback_safe`: whether image rollback alone proves data recovery. / Прими решение по независимым release gates и границам rollback. |
| `kubernetes` 73–84 | `current_endpoints`: ready Pod names matching every Service selector; `selector_patch`=`{"app":"api"}`; `after_patch_endpoints`: ready matching names after patch; `next_evidence`: `node-capacity-and-requests` for FailedScheduling, `previous-container-logs` for supplied BackOff symptom; `change_location`: durable desired-state source (`git` for this GitOps exercise); `cluster_executed`: honest boolean. / Разбери 503 по selectors, readiness и events. |
| `operations` 85–90 | Restore/migrate as in data, supply missing_ids/total_amount, plus `good`: HTTP <500 count; `total`: request count; `rpo_met`: backup_age_minutes ≤ rpo_minutes; `recovery`=`restore-and-reconcile`; `lost_order`: the missing recent order ID. / Восстанови данные, вычисли SLI/RPO, объясни reconciliation. |

`data` and `operations` use actual SQLite; neither executes PostgreSQL tools.
`containers` uses a trusted HTTP harness on `127.0.0.1` with an ephemeral port;
it really sends GET/POST and verifies a new SQLite record independently. It does
not build an image, run Compose, enforce uid, or prove persistence after a real
container recreation. `aws`, `iac`, `delivery`, and `kubernetes` are reduced,
synthetic artifacts. No AWS, Terraform provider, Ansible, live workflow, API
server, scheduler or GitOps controller is executed. IAM checks cover only the
specified single identity Allow, not full effective permission evaluation.
RPO is simplified to backup age. The rubric never claims to measure RTO.

`data`/`operations` реально используют SQLite, не PostgreSQL. `containers`
отправляет HTTP GET/POST в доверенный loopback harness и независимо читает новую
строку SQLite; image/Compose/uid/recreate реально не выполняются. AWS/IaC/delivery/
Kubernetes — сокращённые синтетические артефакты без реальных облака, provider,
Ansible, workflow, API server, scheduler и GitOps controller. IAM — только
указанный identity Allow, не все effective permissions. RPO упрощён до возраста
backup; измерения RTO нет.

## Evidence and debrief / Evidence и разбор

Keep the original failure, hypothesis, changed artifact, checker output and an
observation that could disprove your hypothesis. Explain the daily focus shown
in the app; some focuses (routing, roles, templates, scheduling) require written
analysis rather than execution. Do not claim those were independently checked.
Only after an attempt open [ANSWERS.md](ANSWERS.md). Then prepare/reset to a fresh
seed without the solution. A fixed seed is rehearsal, not a new assessment.

Сохрани исходный отказ, гипотезу, изменённый артефакт, checker output и наблюдение,
которое опровергло бы гипотезу. Объясни фокус дня в приложении. Часть фокусов
(routing, roles, templates, scheduling) требует письменного анализа, а не runtime;
не называй их независимо проверенными. После попытки открой [ANSWERS.md](ANSWERS.md),
затем новый seed без разбора. Тот же seed — повторение, не новая проверка.

Self-rubric / Самопроверка (each 0 cannot, 1 with help, 2 independently with evidence):

1. Cause / Причина: distinguish hypothesis from observed evidence.
2. Verification / Проверка: show an independent result, not only an edited setting.
3. Transfer / Перенос: solve new conditions without copying the previous answer.
4. Limits / Границы: state runtime vs fixture, uncertainty and a safe recovery path.

The checker does **not** score these explanations or English. For English,
separately assess whether another engineer understands the action, evidence and
limit: “In my local training exercise, I… I verified… I have not verified…”

Checker **не** оценивает эти объяснения и английский. Отдельно оцени, поймёт ли
другой инженер действие, evidence и границу опыта.
