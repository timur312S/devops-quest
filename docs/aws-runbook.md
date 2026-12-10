# AWS: обзор и порядок запуска

## Что подготовлено

Target region по умолчанию — us-east-2. Default AWS identity прочитана успешно; секреты не копировались. **Новых ресурсов, IAM permissions и deployments в AWS этой работой не создавалось.** Provider init скачал signed AWS provider; полный schema/mock validation в управляемой сессии заблокирован запретом Unix sockets. Нельзя выдавать подготовленные `.tf` за успешно выполненный plan/apply.

Основной stack: 11 Terraform resources — site bucket и его public-access/ownership/versioning/encryption/lifecycle/policy, OAC, cache policy, response headers policy, CloudFront distribution. Bootstrap: 5 resources для state bucket. Deploy role и inline policy добавляют 2 resources только при осознанной настройке обоих OIDC inputs. Предполагается новый dedicated stack, не импорт чужих ресурсов.

## Публичность и стоимость

Bucket закрыт; CloudFront URL публичен. Личного аккаунта приложения/auth gate в этой версии нет. Согласуй состав публикуемого контента и права перед upload. Пользовательские ответы остаются в браузере и не отправляются в AWS.

Это pay-as-you-go CloudFront configuration, не подписка на flat-rate plan. Нет EC2, EKS, RDS, NAT, hosted zone и отдельного domain. Оплачиваются S3 storage/requests, CloudFront usage сверх доступных льгот и другие выбранные функции. Льготы CloudFront общие для аккаунта, не выделены проекту.

Оценочный учебный сценарий: до 1 GB совокупных site/state versions, до 10 GB CDN egress в месяц, до 50 000 HTTP/HTTPS requests, до 10 000 S3 writes и 50 000 S3 reads. AWS Pricing API на 10 декабря 2026 подтвердил S3 Standard Ohio $0.023/GB-month; S3 GET pricing page указывает $0.0004/1000. Для небольшого проекта разумно заложить **$0–2/месяц**, если общие CloudFront free allowances доступны. Это бюджетная оценка, не потолок счёта: трафик, чужие ресурсы аккаунта, versions, geography, taxes и новые функции меняют результат. До запуска проверь AWS Pricing Calculator и Budget/usage alerts в своём аккаунте. Budget alert не останавливает потребление автоматически.

Официальные pricing/docs:

- https://aws.amazon.com/cloudfront/pricing/
- https://aws.amazon.com/cloudfront/faqs/
- https://aws.amazon.com/s3/pricing/
- https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/private-content-restricting-access-to-s3.html
- https://developer.hashicorp.com/terraform/language/backend/s3
- https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws

## Порядок без неявного apply

1. Обычный Terminal/CI: запусти `npm run check`, `terraform fmt -check -recursive infra`, init/validate и mock test модуля. Не переходи к apply, пока failures не разобраны.
2. Проверь `aws sts get-caller-identity` и region. Выбери выделенные bucket names. Сохрани plan bootstrap и просмотри его. Bootstrap `prevent_destroy` защищает backend от обычного destroy.
3. После отдельного решения о создании ресурсов примени **просмотренный** bootstrap plan. Сохрани его local state в защищённой копии; не коммить в Git. Для совместной эксплуатации выбери отдельный существующий backend или поддерживаемый процесс миграции bootstrap state.
4. В `infra/environments/dev` скопируй примеры в `backend.hcl` и `terraform.tfvars`, замени placeholders реальными несекретными values. Эти файлы игнорируются Git. State/plan никогда не публикуй.
5. Выполни `terraform init -backend-config=backend.hcl`, затем `terraform plan -out=dev.tfplan`. Проверь account guard, ресурсный diff, permissions и стоимость. Apply должен использовать именно просмотренный saved plan; при изменении inputs планировать заново.
6. После apply получи `terraform output` и сопоставь bucket/distribution с intended stack. До upload CloudFront может вернуть 403/404: наличие infrastructure не означает наличие index.html.
7. Собери app: `npm run check`. Для локальной публикации скрипт требует `SITE_BUCKET_NAME`, `CLOUDFRONT_DISTRIBUTION_ID`, `EXPECTED_AWS_ACCOUNT_ID` и `DEPLOY_APPROVED=yes`. Прежде чем задать approval flag, проверь публичность/цель. Скрипт откажется при несовпадающем account или невыделенном bucket.
8. `node scripts/deploy.mjs` загружает immutable assets, остальные файлы и **index.html последним**, затем инвалидирует `/` и `/index.html`. Старые hashed assets сохраняются для rollback и открытых вкладок; нет `sync --delete`.
9. Проверь HTTPS, headers, `/version.json`, загрузку схем, занятие, сохранение progress после reload и английский. DNS/CDN/build/DOM failures диагностируются раздельно.

Пример read-only подготовки из корня проекта:

```bash
terraform -chdir=infra/modules/static-site init -backend=false
terraform -chdir=infra/modules/static-site validate
terraform -chdir=infra/modules/static-site test
aws sts get-caller-identity
```

Эти команды не предназначены для создания AWS-ресурсов. Provider plugin запускается локально и требует разрешённого IPC/socket environment.

## GitHub Actions и OIDC

Создай свой repository отдельно. Workflow `Checks` работает на PR/main без AWS credentials. Workflow `Publish static app to AWS` запускается только вручную и только на main, использует environment `dev`. Настрой branch/environment protection по возможностям своего GitHub plan.

Переменные environment: `AWS_DEPLOY_ROLE_ARN`, `EXPECTED_AWS_ACCOUNT_ID`, `AWS_REGION`, `SITE_BUCKET_NAME`, `CLOUDFRONT_DISTRIBUTION_ID`. Секретные долговременные AWS keys не нужны.

В AWS используй уже существующий account-level GitHub OIDC provider либо отдельно спроектируй его создание. Укажи точный ожидаемый subject текущего repository/environment и audience `sts.amazonaws.com`. Для новых repositories формат subject может содержать immutable IDs; не подставляй автоматически старый `repo:owner/name:...`. IAM role включается, только когда заданы provider ARN и subject. Не используй wildcard trust.

Workflow вручную публикует bundle, но не выполняет Terraform apply и не меняет infrastructure permissions. SHA action pins проверены по официальным release refs; Dependabot предлагает обновления через PR.

## Rollback и очистка

Rollback выполняется повторной публикацией предыдущего проверенного source commit/build с сохранением его assets и metadata. Проверь schema/localStorage compatibility новой и старой версии; browser progress не восстановится из S3 автоматически. После rollback сравни version.json и пройди занятие.

При завершении lab сначала оцени, какие resources/данные нужны. Не запускай generic destroy для общего аккаунта. Удали/отключи только этот stack по просмотренному destroy plan. S3 с versioning может содержать old versions/delete markers; force_destroy=false намеренно блокирует неявное удаление данных. Backend уничтожается последним и требует снятия prevent_destroy отдельной осознанной правкой и сохранённого state.

## Усиление публикации · 1.0.1

Перед первой записью deploy проверяет clean commit metadata сборки, STS account, HeadBucket с expected owner и реальный CloudFront default origin/ARN/status. IAM publish role дополнительно читает GetDistribution для своей distribution. При любой ошибке публикация останавливается до upload. Три contract tests проверяют порядок и отказы на подставленных ответах CLI; они не создают ресурсы и не заменяют настоящий cloud smoke. Read-only основания: https://docs.aws.amazon.com/cli/latest/reference/s3api/head-bucket.html и https://docs.aws.amazon.com/cli/latest/reference/cloudfront/get-distribution.html.
