# Debrief after an attempt / Разбор после попытки

This is a method, not fixed numbers for your seed. Preserve your first failure
before reading. Copying this does not demonstrate independent practice. Repeat
with a fresh case and explain the changed condition without this file.

Это метод, не готовые числа для seed. Сохрани первый отказ перед чтением.
Копирование не доказывает самостоятельность. Повтори на новом случае и объясни
изменённое условие без этого файла.

## Git / Дни 19–28

`len(rows)` counts objects, not errors. Validate that input is a list, every item
is a dict, and `type(item.get('errors')) is int` with value ≥0; bool is an int
subclass, so `isinstance(value, int)` alone is insufficient. Sum only after
validating every row. Catch input/validation errors at the CLI boundary, exit 2
without printing a successful JSON. A plausible core:

`len(rows)` считает объекты, не ошибки. Проверь list, dict для каждого элемента,
`type(item.get('errors')) is int` и ≥0. bool — подкласс int; одного isinstance
недостаточно. Суммируй только после полной валидации. Ошибку входа обработай на
границе CLI с exit 2 без успешного JSON.

```python
if not isinstance(rows, list):
    raise ValueError('expected list')
for row in rows:
    if not isinstance(row, dict) or type(row.get('errors')) is not int or row['errors'] < 0:
        raise ValueError('errors must be a nonnegative integer')
result = sum(row['errors'] for row in rows)
```

Use local `git -c user.name=... -c user.email=... commit` (or repo-local config),
never global identity changes. Stage `report.py` explicitly; inspect `git diff
--cached` and `git status`, commit on repair. If a training secret entered history,
removing it in a later commit does not erase that history. Begin a fresh exercise
rather than rehearsing destructive history rewriting on a real project. In a
real leak, credential revocation is separate from Git cleanup.

Используй параметры `git -c user.name=... -c user.email=... commit` или repo-local
config. Stage только report.py, проверь cached diff/status. Удаление секрета
следующим commit не удаляет историю. Для этой работы начни свежий случай, не
репетируй переписывание истории на реальном проекте.

## Restore / Дни 29–34

Open separate SQLite connections; use `source.backup(destination)` or a safe copy
while these fixture databases have no writers. Add `status TEXT NOT NULL DEFAULT
'restored'` to the restored orders table. SELECT every `(id, amount)` and compare
with backup. Compare live IDs to restored IDs to discover a newer missing order;
copying live.db would hide the recovery gap and fail. Leave source databases
untouched. PostgreSQL needs its own tool/version/roles/extensions validation.

Открой отдельные SQLite connections, используй source.backup(destination) или
копию при отсутствии writers в fixture. Добавь `status TEXT NOT NULL DEFAULT
'restored'` в restored.orders. Сравни все id/amount с backup и IDs live/restored.
Копия live.db скрыла бы потерю и не пройдёт. PostgreSQL потребует отдельной
проверки инструментов, версий, ролей и extensions.

## AWS / Дни 35–46

The single statement permits only GetObject on the fixture reports object ARN.
Only `read` is allowed in this restricted identity-policy exercise. Wildcard
Action or Resource would widen access. Count a set of AZs with healthy targets,
not total targets; multiply the given hourly price by the given hours. These
numbers omit transfer/storage/tax and say nothing about live capacity or total
AWS billing. Full IAM evaluation must also consider other policy layers.

Один statement разрешает только GetObject для reports object ARN. В этом
ограниченном identity contract разрешён лишь read. Wildcard Action/Resource
расширит доступ. Считай множество зон с healthy targets, не число targets.
Стоимость — заданная ставка × часы; трафик/storage/налоги исключены. Это не
live capacity, не полный AWS bill и не все уровни IAM.

## HTTP/container contract / Дни 47–54

Use `/ready`, `volume/data.db`, `training/api@` plus the supplied digest, and a
positive integer uid (for example 10001). `survives_recreate` contains only
`volume/data.db`; `docker_executed` is false. The harness checks real HTTP and a
fresh persisted record. Healthy `/health` always returns 200 in this harness,
while `/ready` depends on dependency_ready. Therefore green health cannot prove
ready routing or a user write. uid/image/recreation are contract checks only.

Используй `/ready`, `volume/data.db`, `training/api@` + digest и положительный uid
(например 10001). survives_recreate содержит только volume/data.db;
docker_executed=false. Harness проверяет настоящий HTTP и новую запись SQLite.
`/health` всегда 200 в этом harness, `/ready` зависит от dependency_ready.
uid/image/recreate проверены только как контракт.

## IaC / Дни 55–64

Find every action list containing `delete`, including delete/create replacement.
Block those addresses and set apply=false for this deliberately destructive
exercise. A running owner means wait; an apparently stopped owner requires
verification of ownership and state before considering unlock. Do not infer
that stopped means safe force-unlock. Preserve separate dev/prod state keys.
Render each inventory host to `listen=` followed by its own port; no live
Ansible idempotence or Terraform locking has been tested.

Найди все actions с delete, включая replace. Заблокируй адреса, apply=false в
этой намеренно разрушительной работе. Живой owner → wait; остановленный →
сначала проверка owner/state, не автоматический force-unlock. Сохрани разные
state keys dev/prod, рендери каждому host его listen=port. Это не выполненные
Ansible idempotence и Terraform locking.

## Delivery / Дни 65–72

Use an AND of three gates: all jobs success, approval, identical digest. One
failed gate is sufficient to block. release_digest=null when blocked. Construct
the standard environment OIDC subject from the fixture identity. A real trust
policy also needs audience and authorization review. rollback_digest is the
previous artifact, but database_rollback_safe=false: restoring an old image does
not prove data restoration or migration compatibility.

Три gate связаны И: все jobs success, approval, одинаковый digest. Один отказ
блокирует. При блокировке release_digest=null. Subject OIDC строится из fixture
identity; для реального trust нужны audience и authorization review. Возврат
previous digest не восстанавливает данные: database_rollback_safe=false.

## Kubernetes / Дни 73–84

Filter ready Pods by all current Service selectors. Then apply the proposed
`app: api` selector on paper and recompute, still requiring ready=true. The
second Pod remains unready; the result may still be empty. For the supplied
FailedScheduling event inspect node capacity versus requests; for the supplied
restart BackOff symptom inspect previous container logs. Neither proves root
cause. Keep the durable change in git; cluster_executed=false. A real cluster
requires EndpointSlice/probe/event/rollout evidence beyond this fixture.

Фильтруй ready Pods по всем текущим selectors. Затем мысленно исправь app:api и
пересчитай, сохраняя ready=true. Результат может остаться пустым. Для данного
FailedScheduling нужны capacity/requests, для данного restart BackOff — previous
logs. Это направление проверки, не доказанная root cause. Изменение хранится в
git; cluster_executed=false. Настоящий кластер требует additional evidence.

## Operations / Дни 85–90

Restore as in data. Count good statuses below 500 and all requests, not only
successful ones. Compare backup age to the RPO target. missing_ids and lost_order
identify order 99 in these fixtures; explain why a fresh backup could change
that outcome in a different system. recovery=restore-and-reconcile separates
recovering a database from identifying/replaying the missing user action.
Rollback is about version selection; reconciliation must preserve business
correctness. RTO has not been measured.

Восстанови как в data. Good — статусы <500; total включает отказы. Сравни возраст
backup с RPO. В этих fixtures missing_ids/lost_order указывают заказ 99; объясни,
как свежий backup мог бы изменить результат в другой системе.
restore-and-reconcile разделяет восстановление БД и сверку/повтор потерянного
действия. Rollback выбирает версию, reconciliation сохраняет корректность
пользовательских данных. RTO не измерялся.
