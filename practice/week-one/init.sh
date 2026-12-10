#!/usr/bin/env bash
set -euo pipefail
quest_work="${QUEST_WORK:-/work}"
mkdir -p -- "$quest_work"
cd -- "$quest_work"
if [[ -e .quest-initialized ]]; then
  printf 'Среда уже подготовлена; существующие файлы не заменены.\n'
else
  if [[ -n "$(ls -A .)" ]]; then printf 'Нужна пустая учебная папка. Существующие данные не заменены.\n' >&2; exit 1; fi
  mkdir config cases bin incident
  printf 'MODE=training\n' > config/private.conf
  chmod 000 config/private.conf
  printf 'INFO boot\nERROR config missing\nINFO retry\nERROR worker stopped\n' > app.log
  printf 'INTERVAL=broken\n' > worker.conf
  printf 'INTERVAL=broken\n' > incident/worker.conf
  chmod 000 incident/worker.conf
  printf 'TRAINING FIXTURES, NOT LIVE HOST METRICS\nCASE_A: disk_available_gib=12 inode_available=0 error=cannot_create_file\nCASE_B: disk_available_gib=12 inode_available=50000 memory_total_mib=4096 memory_available_mib=40 log=OOM\n' > cases/resources.txt
  cat > bin/quest-greet <<'QUEST_GREETER'
#!/bin/bash
if [[ "${APP_MODE:-}" != training ]]; then
  printf 'ERROR APP_MODE must be training\n' >&2
  exit 4
fi
printf 'hello from training\n'
QUEST_GREETER
  chmod 700 bin/quest-greet
  printf 'week-one\n' > .quest-initialized
fi
printf '\nDevOps Quest · основы Linux, дни 1–10\n'
printf 'Учебная папка: %s\n' "$PWD"
printf 'Задания — в браузере. Проверка: bash /opt/quest/check.sh НОМЕР_ДНЯ\n'
printf 'Для дня 7: bash /opt/quest/worker.sh\n'
printf 'Файлы временные. Перед exit перенеси наблюдения в заметку браузера.\n\n'
if [[ "${1:-}" != '--prepare-only' ]]; then exec bash --noprofile --norc; fi
