# static-site

Модуль для статического frontend: private S3 REST origin → CloudFront с OAC. Вызывается из `infra/environments/dev`. Backend, AWS provider configuration и IAM deploy role принадлежат вызывающему root, а не этому модулю.

## Inputs

| Имя | Тип | Значение по умолчанию | Назначение |
| --- | --- | --- | --- |
| `bucket_name` | string | обязательный input | Глобально уникальное имя site bucket; root dev выбирает project/account/region |
| `environment` | string | `dev` | Метка окружения в комментарии distribution; сама по себе не изолирует окружения |

## Outputs

`bucket_name`, `bucket_arn`, `distribution_id`, `distribution_arn`, `url`. Выведенные ID связывают publish script с конкретным stack.

## Ресурсы и defaults

11 ресурсов: S3 bucket, public access block, ownership controls, versioning, AES256 encryption, lifecycle policy, bucket policy, OAC, cache policy, response headers policy и CloudFront distribution. Это подсчёт конфигурации, а не результат реального plan.

- Bucket не public, ACL отключены. CloudFront получает GetObject только для своей distribution ARN. Не-HTTPS доступ к bucket запрещён.
- `force_destroy = false`: непустой bucket нельзя удалить автоматически. Noncurrent site object versions удаляются через 30 дней; незавершённые multipart uploads — через 7 дней. Это не стратегия архивного хранения.
- OAC всегда подписывает origin requests. CloudFront перенаправляет viewer HTTP на HTTPS; GET/HEAD, gzip/Brotli, PriceClass_100.
- Default CloudFront certificate и hostname; custom domain, DNS и ACM certificate не создаются.
- Cache policy допускает TTL 0, default 1 час, max 1 год. Publish script задаёт immutable для hashed assets и no-cache для index/остальных файлов.
- CSP, HSTS, nosniff, frame/referrer/permissions headers уменьшают поверхность атаки. Login/auth gate отсутствует; CloudFront URL публичен.
- Access logs, WAF, alarms и custom domain не включены. Их добавление требует требований к данным, срокам хранения и стоимости.

## Проверка

Из корня проекта: `make infra-check`. Тест `tests/security.tftest.hcl` использует mock AWS provider и проверяет четыре базовых security defaults. Он не доказывает реальные IAM permissions, доступность CDN или успешный deployment. После публикации нужны реальные HTTP и browser checks по AWS runbook.
