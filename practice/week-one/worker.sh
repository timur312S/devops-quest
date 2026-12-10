#!/usr/bin/env bash
set -u
cd -- "${QUEST_WORK:-/work}" || exit 2
if [[ ! -r worker.conf ]]; then
  printf 'ERROR config unreadable\n' >> worker.log
  exit 3
fi
quest_interval="$(sed -n 's/^INTERVAL=//p' worker.conf 2>/dev/null)"
if [[ ! "$quest_interval" =~ ^[1-5]$ ]]; then
  printf 'ERROR invalid interval\n' >> worker.log
  exit 2
fi
trap 'printf "STOPPED by TERM\n" >> worker.log; exit 0' TERM
trap 'printf "STOPPED by INT\n" >> worker.log; exit 0' INT
printf 'RUNNING interval=%s\n' "$quest_interval" >> worker.log
while :; do
  printf 'heartbeat\n' >> heartbeat.txt
  sleep "$quest_interval"
done
