# ADR 0001 — Статический frontend и два способа запуска

Статус: принято для текущей версии. Дата: 10 декабря 2026.

## Контекст

Курс, карточки и упражнения поставляются с frontend. Нет server API, общей БД, login или cloud sync. Локальная работа обязательна; AWS размещение возможно позже.

## Решение

Локально используем готовый `dist` и Node HTTP server либо тот же server в Docker. На AWS публикуем статические файлы в private S3 origin за CloudFront/OAC. Не добавляем EKS, EC2, RDS или NAT без продуктовой необходимости. Docker image не используется AWS stack этой версии.

Terraform управляет ресурсами; build — файлами приложения; release — их публикацией. State хранится отдельно от site assets. CI только проверяет, ручной publish workflow получает временные OIDC credentials и не выполняет Terraform apply.

## Последствия

Небольшая эксплуатационная поверхность и отсутствие постоянно работающего app server. CloudFront URL публичен; private origin не защищает курс паролем. Progress принадлежит browser origin и переносится JSON backup. При добавлении accounts/sync/API нужно пересмотреть архитектуру, угрозы, стоимость и восстановление данных. Текущий stack не следует представлять как готовую production platform.
