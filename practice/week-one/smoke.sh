#!/usr/bin/env bash
# Developer/CI fixture, not the student's guided solution.
set -euo pipefail
quest_home="${QUEST_HOME:-/opt/quest}"
quest_work="${QUEST_WORK:-/work}"
bash "$quest_home/init.sh" --prepare-only
cd -- "$quest_work"
uname -s > inventory.txt
bash "$quest_home/check.sh" 1
mkdir -p project/config project/logs
printf 'ready\n' > project/config/ready.txt
bash "$quest_home/check.sh" 2
mkdir -p day3/config
printf 'MODE=training\n' > day3/config/app.conf
ln -s config/app.conf day3/current.conf
bash "$quest_home/check.sh" 3
grep ERROR app.log > errors.txt
grep INFO app.log > infos.txt
bash "$quest_home/check.sh" 4
chmod 600 config/private.conf
bash "$quest_home/check.sh" 5
sleep 300 &
job_pid=$!
kill -TERM "$job_pid"
set +e
wait "$job_pid"
job_status=$?
set -e
printf '%s\n' "$job_status" > exit-status.txt
bash "$quest_home/check.sh" 6
set +e
bash "$quest_home/worker.sh"
worker_status=$?
set -e
[[ "$worker_status" == 2 ]]
printf 'INTERVAL=1\n' > worker.conf
bash "$quest_home/worker.sh" &
worker_pid=$!
trap 'kill -TERM "$worker_pid" 2>/dev/null || true; wait "$worker_pid" 2>/dev/null || true' EXIT
sleep 2
kill -TERM "$worker_pid"
wait "$worker_pid"
trap - EXIT
bash "$quest_home/check.sh" 7
printf 'CASE_A=inodes\nCASE_B=memory\n' > diagnosis8.txt
bash "$quest_home/check.sh" 8
PATH="$PWD/bin:$PATH" APP_MODE=training quest-greet > greeting.txt
bash "$quest_home/check.sh" 9
set +e
QUEST_WORK="$quest_work/incident" bash "$quest_home/worker.sh"
incident_status=$?
set -e
[[ "$incident_status" == 3 ]]
chmod 600 incident/worker.conf
set +e
QUEST_WORK="$quest_work/incident" bash "$quest_home/worker.sh"
incident_status=$?
set -e
[[ "$incident_status" == 2 ]]
printf 'INTERVAL=1\n' > incident/worker.conf
QUEST_WORK="$quest_work/incident" bash "$quest_home/worker.sh" &
worker_pid=$!
trap 'kill -TERM "$worker_pid" 2>/dev/null || true; wait "$worker_pid" 2>/dev/null || true' EXIT
sleep 2
kill -TERM "$worker_pid"
wait "$worker_pid"
trap - EXIT
bash "$quest_home/check.sh" 10
printf 'Linux foundations shell smoke passed.\n'
