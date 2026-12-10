# Bootstrap Terraform state

Отдельный root для S3 bucket, где root `environments/dev` будет хранить state и lockfile. Bucket приложения и bucket state — разные ресурсы. Bootstrap создаёт 5 ресурсов: bucket, versioning, encryption, public access block и запрет HTTP через policy.

Inputs: `region` (default `us-east-2`), `account_id` и `state_bucket_name` (обязательные). Output: `state_bucket`. Реальные значения внеси в локальный `terraform.tfvars` по примеру; account guard ограничивает provider выбранным account.

`prevent_destroy = true` и `force_destroy = false` защищают от обычного destroy. Эти настройки не заменяют backup и IAM protections: пользователь с достаточными AWS правами может удалить данные вне Terraform.

**Bootstrap использует local state.** Он нужен для будущего управления самим state bucket. Сохраняй его отдельно, шифруй, ограничивай доступ и проверяй восстановление. Не клади его в Git или общий ZIP. Для общей эксплуатации перенеси bootstrap state в отдельный управляемый backend по проверенному плану миграции; не удаляй исходный state до подтверждения миграции.

Сначала выполни общие проверки из `infra/README_RU.md`. Дальнейшие init/plan/apply делаются по `docs/aws-runbook.md`; скрипты упаковки и `make infra-check` ничего здесь не создают. При завершении проекта backend удаляется последним, после сохранения state/нужных данных и отдельного review.
