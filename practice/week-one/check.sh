#!/usr/bin/env bash
# Local artifact checks, not tamper-proof assessment or a browser result API.
set -uo pipefail
cd -- "${QUEST_WORK:-/work}" || exit 2
quest_day="${1:-}"
quest_fail=0
check() {
  local description="$1"; shift
  if "$@"; then printf 'PASS · %s\n' "$description"; else printf 'FAIL · %s\n' "$description"; quest_fail=1; fi
}
file_equals() { [[ -f "$1" ]] && [[ "$(cat -- "$1")" == "$2" ]]; }
private_mode() {
  local mode
  mode="$(stat -c %a config/private.conf 2>/dev/null)" || mode="$(stat -f %Lp config/private.conf 2>/dev/null)" || return 1
  [[ "$mode" == 600 ]] && file_equals config/private.conf 'MODE=training'
}
incident_mode() {
  local mode
  mode="$(stat -c %a incident/worker.conf 2>/dev/null)" || mode="$(stat -f %Lp incident/worker.conf 2>/dev/null)" || return 1
  [[ "$mode" == 600 ]]
}
nonzero_status() { local n; n="$(cat exit-status.txt 2>/dev/null)" || return 1; [[ "$n" =~ ^[0-9]{1,3}$ ]] && ((10#$n > 0 && 10#$n <=255)); }
correct_link() { [[ "$(readlink day3/current.conf)" == config/app.conf ]] && file_equals day3/current.conf 'MODE=training'; }
case "$quest_day" in
  1) check 'inventory.txt содержит имя ядра этой среды' file_equals inventory.txt "$(uname -s)" ;;
  2) check 'Есть каталоги project/config и project/logs' test -d project/config
     check 'Есть project/logs' test -d project/logs
     check 'Маркер ready сохранён по нужному пути' file_equals project/config/ready.txt ready ;;
  3) check 'Есть конфигурация MODE=training' file_equals day3/config/app.conf 'MODE=training'
     check 'current.conf — symlink' test -L day3/current.conf
     check 'Цель ссылки — config/app.conf; чтение успешно' correct_link
     ;;
  4) check 'Оригинал журнала не изменён' file_equals app.log $'INFO boot\nERROR config missing\nINFO retry\nERROR worker stopped'
     check 'ERROR-выборка точная' file_equals errors.txt $'ERROR config missing\nERROR worker stopped'
     check 'INFO-выборка точная' file_equals infos.txt $'INFO boot\nINFO retry' ;;
  5) check 'Файл имеет 600 и исходное содержимое' private_mode ;;
  6) check 'Сохранён ненулевой код 1–255' nonzero_status
     printf 'Ограничение: число не доказывает происхождение команды; объясни свои действия отдельно.\n' ;;
  7) check 'Исправлен интервал' file_equals worker.conf 'INTERVAL=1'
     check 'Есть heartbeat' test -s heartbeat.txt
     check 'Был диагностированный отказ' grep -qx 'ERROR invalid interval' worker.log
     check 'Был запуск' grep -qx 'RUNNING interval=1' worker.log
     check 'Worker обработал остановку' grep -qx 'STOPPED by TERM' worker.log ;;
  8) check 'Диагнозы двух учебных снимков' file_equals diagnosis8.txt $'CASE_A=inodes\nCASE_B=memory' ;;
  9) check 'Сохранён вывод приложения с APP_MODE=training' file_equals greeting.txt 'hello from training'
     check 'Учебный executable доступен на исполнение' test -x bin/quest-greet ;;
  10) check 'Права конфигурации 600' incident_mode
      check 'Исправлен INTERVAL' file_equals incident/worker.conf 'INTERVAL=1'
      check 'Был отказ чтения' grep -qx 'ERROR config unreadable' incident/worker.log
      check 'Был отказ содержимого' grep -qx 'ERROR invalid interval' incident/worker.log
      check 'Был успешный запуск' grep -qx 'RUNNING interval=1' incident/worker.log
      check 'Есть heartbeat' test -s incident/heartbeat.txt
      check 'Свой worker остановлен TERM' grep -qx 'STOPPED by TERM' incident/worker.log
      printf 'Ограничение: файлы не доказывают свежесть/происхождение каждого события.\n' ;;
  *) printf 'Использование: bash /opt/quest/check.sh 1..10\n' >&2; exit 2 ;;
esac
if ((quest_fail)); then printf 'Исправь FAIL и проверь снова.\n'; exit 1; fi
printf 'Артефакты дня %s соответствуют условиям. Объяснение и самостоятельность проверяются отдельно.\n' "$quest_day"
