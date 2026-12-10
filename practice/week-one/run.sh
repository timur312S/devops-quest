#!/usr/bin/env bash
set -euo pipefail
quest_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
command -v docker >/dev/null || { printf 'Docker CLI не найден. Установи Docker Desktop из официального источника.\n'; exit 1; }
docker info >/dev/null || { printf 'Docker daemon недоступен. Открой Docker Desktop и дождись готовности.\n'; exit 1; }
docker build --tag devops-quest-week-one:local "$quest_dir"
docker run --rm -it --init \
  --network none --read-only --cap-drop ALL \
  --security-opt no-new-privileges --pids-limit 64 \
  --memory 128m --cpus 1 \
  --tmpfs /work:rw,nosuid,nodev,exec,size=16m,mode=1777 \
  devops-quest-week-one:local
