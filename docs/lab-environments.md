# Где выполнять практику

Mac Terminal — это терминал macOS, а не Linux. Команды pwd/cd/ls/cat/git/curl и многие shell-примеры работают локально. Команды free/ss/systemctl, /proc и часть process/network semantics требуют Linux. AWS CLI требует своего разрешённого account/profile; kubectl — подходящего context и RBAC.

Для начала достаточно собственного project folder, Node.js и Git. Не нужно создавать EKS, EC2 или RDS ради чтения первых модулей.

## Локальный Linux для основных команд

Если Docker Desktop уже установлен и работает, можно использовать отдельный временный Ubuntu container. Выполняй в обычном Terminal; команда скачивает официальный image и запускает интерактивную shell:

```bash
docker run --rm -it --name quest-linux ubuntu:24.04 bash
```

Это локальный container, не AWS instance. Внутри могут отсутствовать ps/free/ss/dig/curl. Для собственного временного container установи нужные учебные пакеты:

```bash
apt-get update
apt-get install -y procps iproute2 dnsutils curl ca-certificates
```

Не выполняй эти package commands на незнакомой рабочей системе. Container по умолчанию может иметь root user внутри, но это не основание запускать production workload от root. Команда exit завершит shell, а --rm удалит этот временный container и его внутренние изменения. Host files не монтируются в примере.

Systemd обычно не является PID 1 такого container: systemctl lab требует подходящей Linux VM или существующего учебного Linux host. Контейнер не заменяет VM для всех упражнений.

## Существующий Linux host и SSH

Для своего учебного EC2/VM используй известные адрес, имя пользователя и собственный key. Не создавай новый ресурс без проверки стоимости. Никому не отправляй private key и не коммить его в Git.

Общий шаблон, который надо заполнить своими значениями:

```bash
ssh -o IdentitiesOnly=yes -i /path/to/your-private-key USER@HOST
```

- ssh запускается на твоём Mac, а команды после входа — на удалённой ОС.
- -i выбирает key file; IdentitiesOnly=yes ограничивает предлагаемые identities.
- USER зависит от настроенной системы; HOST — разрешённый собственный host.
- SSH host key проверяет сервер. Не отключай проверку ради подключения и не принимай неожиданную смену ключа без выяснения причины.
- Сетевой доступ к SSH, серверная учётная запись и право читать application data — разные проверки.

## Облачные и Kubernetes labs

Сначала `aws sts get-caller-identity` и intended region. Для kubectl — `kubectl config current-context` и namespace. Учебные имена catalog-api/demo/POD_NAME — placeholders, их нужно сопоставить со своей средой. Не экспериментируй с неизвестным production context.

Если нужной среды нет, разбери пример и отметь, что реальная проверка пока не выполнена. Такая честная запись полезнее фиктивной отметки «успешно». Коммерческие облачные resources и real labs — отдельный этап после account/budget/plan review.

Официальные справочники: https://docs.docker.com/reference/cli/docker/container/run/ и https://man.openbsd.org/ssh.
