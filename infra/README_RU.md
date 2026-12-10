> Public release update: Docker build/run, Linux lab and Terraform validate/mock tests passed in GitHub CI. See [verification](../docs/verification.md). The authoring host limitations below remain host-specific; no AWS deployment was performed.

# Инфраструктура DevOps Quest

Этот каталог — исходники инфраструктуры, которые можно проверить, хранить в Git и воспроизвести. Здесь нет созданного AWS-окружения, Terraform state или ключей доступа. Весь проект находится на уровень выше; начинай с этого файла, если изучаешь его инженерную часть.

## Что где находится

| Путь от корня проекта | Назначение |
| --- | --- |
| `infra/bootstrap/` | Отдельный Terraform root: защищённый S3 bucket для state приложения |
| `infra/modules/static-site/` | Переиспользуемый модуль: private S3 origin, OAC, CloudFront |
| `infra/environments/dev/` | Единственное подготовленное окружение: account guard, модуль, optional OIDC deploy role |
| `.terraform-version` | Проверяемая версия Terraform: 1.17.2 |
| `.terraform.lock.hcl` в roots | Зафиксированный выбор AWS provider и контрольные суммы; сохраняются в Git |
| `Dockerfile`, `compose.yaml` | Альтернативный локальный запуск приложения в контейнере |
| `.github/workflows/ci.yml` | Проверки приложения, Terraform и контейнера без AWS credentials |
| `.github/workflows/deploy.yml` | Ручная публикация статической сборки из main с OIDC |
| `scripts/check-infrastructure.mjs` | Общий локальный запуск Terraform fmt/init/validate/mock tests |
| `scripts/deploy.mjs` | Публикация assets, затем index; account guard, без Terraform apply |
| `docs/aws-runbook.md` | Порядок AWS запуска, стоимость, OIDC, rollback и очистка |
| `docs/infrastructure-recovery.md` | Резервирование и восстановление исходников, state, build и progress |
| `docs/adr/` | Причины архитектурных решений |
| `docs/diagrams/infrastructure.svg` | Самостоятельная векторная схема инфраструктуры |
| `docs/verification.md` | Что реально проверено и что осталось проверить |

Нет пустых каталогов staging/production: они создали бы впечатление готовых окружений. Если они понадобятся, создай отдельный root, backend key, account guard и publish role. Перед production оцени отдельный AWS account. Не переключай существующий dev state на другое окружение простой заменой переменных.

## Как работает приложение

![Архитектура локального и AWS запуска](../docs/diagrams/infrastructure.svg)

Сплошные бирюзовые стрелки показывают запросы и передачу файлов; пунктирные синие — управление и авторизацию. Разделы LOCAL и AWS — разные варианты размещения. В схеме опущены DNS, CDN cache misses и внутренние AWS API.

В AWS браузер получает HTML/CSS/JavaScript по HTTPS через CloudFront. CloudFront читает private S3 REST origin с подписанными OAC requests. **CloudFront URL публичен:** закрытый bucket не добавляет пользователям login. Контейнер на AWS не запускается. Прогресс остаётся в браузере; state Terraform не содержит учебный прогресс.

Terraform создаёт ресурсы, `npm run build` собирает приложение, deployment загружает готовые файлы. Эти три операции не заменяют друг друга.

## Минимальные требования

- Node.js 24 LTS и npm для разработки; готовый `dist` работает через Node static server без npm install.
- Terraform 1.17.2 для одинаковых локальных и CI проверок. Ограничение в коде шире: >=1.10, <2.0.
- AWS provider выбран в lockfile; обновляй его отдельной проверяемой правкой, а не каждым init.
- Python 3 для резервного ZIP; Docker Desktop нужен только для контейнерного варианта.
- AWS CLI и отдельная рабочая авторизация нужны позже для своего AWS account. Секреты не вписываются в `.tf`, YAML или примеры.

## Проверить без создания AWS-ресурсов

Запускай **из корня `project`** в обычном Terminal. Init скачивает provider и создаёт локальную `.terraform`; нужны сеть и разрешённый запуск provider plugin. AWS credentials для этих schema/mock проверок не требуются.

```bash
terraform version
make infra-fmt
make infra-check
docker compose config --quiet
```

| Команда | Действие и ожидаемый результат |
| --- | --- |
| `terraform version` | Показывает установленную версию; `.terraform-version` сама по себе не устанавливает Terraform |
| `make infra-fmt` | Только проверяет стиль; exit code 0 означает корректный формат |
| `make infra-check` | fmt → init/validate всех roots → mock tests модуля; останавливается на первой ошибке |
| `docker compose config --quiet` | Проверяет Compose configuration без запуска контейнера; успех обычно без вывода |

`-backend=false` при init не подключает удалённый state; `-lockfile=readonly` запрещает незаметно менять выбор provider; `-input=false` запрещает интерактивный ввод. Terraform mock tests здесь используют `command = plan` и mock AWS provider: это не реальный план AWS и не apply.

В текущей управляемой сессии прошли fmt и разбор Compose. Terraform schema/mock checks требуют Unix IPC socket и ранее были заблокированы средой. Доступ к Docker daemon тоже был заблокирован. Поэтому успешные validate, mock test, Docker build/run, настоящий plan/apply и cloud smoke **не заявляются**. Инструкции и CI подготовлены для выполнения в обычном Terminal/GitHub runner.

## Порядок подготовки своего AWS

1. Открой [AWS runbook](../docs/aws-runbook.md), проверь публичный состав приложения и бюджет.
2. Проверь intended identity через `aws sts get-caller-identity`. Эта команда читает identity, ресурсы не создаёт.
3. В bootstrap скопируй `terraform.tfvars.example` в `terraform.tfvars`, задай свой account ID, region и уникальное имя state bucket. Получи и просмотри bootstrap plan; создание bucket — отдельная операция после review.
4. Сохрани bootstrap state в защищённом месте. Пример bootstrap использует local backend; ZIP проекта его намеренно не содержит.
5. В dev скопируй `backend.hcl.example` и `terraform.tfvars.example`, убрав `.example`. Укажи созданный state bucket и intended account; `use_lockfile = true` включает S3 locking.
6. Подключи backend, получи сохранённый dev plan и проверь diff. Применение выполняется отдельно и только для просмотренного плана.
7. После infrastructure и build настрой target bucket/distribution из Terraform outputs. Выполни controlled publication по runbook; затем проверь HTTPS, version и реальное упражнение.

Готовых credentials и реальных tfvars в комплекте нет. OIDC роль выключена по умолчанию; она требует существующий GitHub provider и точный subject. У publish role права на файлы конкретного bucket и invalidation конкретной distribution; менять инфраструктуру она не может.

## Git и резервирование

В Git сохраняются `.tf`, примеры inputs, lockfiles, workflows, scripts и документация. State, plan, `.terraform`, реальные tfvars/backend config, `.env`, credential/key files и зависимости исключены из ZIP и Git. Проверка имени файла и поиск распространённых ключей — дополнительная защита; они не распознают все виды секретов.

Из корня проекта:

```bash
python3 scripts/package.py
```

Получишь в `output/releases` два ZIP: полный проект и отдельно инфраструктурные исходники, а также отчёт и SHA-256. Скрипт не собирает приложение, не запускает Docker и не подключается к AWS. Он проверяет CRC и хэши содержимого архива. Как восстановиться — [в отдельной инструкции](../docs/infrastructure-recovery.md).

## Официальные основания решений

- [S3 backend и native locking](https://developer.hashicorp.com/terraform/language/backend/s3)
- [Terraform dependency lockfile](https://developer.hashicorp.com/terraform/language/files/dependency-lock)
- [Terraform tests и mock providers](https://developer.hashicorp.com/terraform/language/tests/mocking)
- [CloudFront OAC для private S3 origin](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html)
- [GitHub Actions OIDC в AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)

Ссылки объясняют применённые механизмы. Статус фактической проверки этого проекта смотри в `docs/verification.md`.
