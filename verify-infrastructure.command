#!/bin/zsh
# User-run verification in ordinary Terminal; no AWS apply or publication.
set -euo pipefail
cd -- "${0:A:h}"
quest_suffix="$(date +%Y%m%d%H%M%S)-$$"
quest_app_image="devops-quest-verify:${quest_suffix}"
quest_lab_image="devops-quest-linux-verify:${quest_suffix}"
quest_container="quest-verify-${quest_suffix}"
quest_started=no
cleanup() {
  if [[ "$quest_started" == yes ]]; then docker rm -f "$quest_container" >/dev/null 2>&1 || true; fi
  docker image rm "$quest_app_image" "$quest_lab_image" >/dev/null 2>&1 || true
}
trap cleanup EXIT
print 'Проверка инфраструктуры DevOps Quest. AWS resources не создаются.'
print 'Нужны Node.js 24–26, Terraform и запущенный Docker Desktop.'
for quest_tool in node terraform docker; do command -v "$quest_tool" >/dev/null; done
node scripts/check-infrastructure.mjs
docker compose config --quiet
docker info >/dev/null
# Unique tags and container names prevent interference with the running app.
docker build --build-arg APP_GIT_SHA=local-runtime-verification --tag "$quest_app_image" .
quest_started=yes
docker run -d --name "$quest_container" --read-only --cap-drop ALL \
  --security-opt no-new-privileges --pids-limit 128 --memory 256m \
  -p 127.0.0.1::8080 "$quest_app_image"
quest_address="$(docker port "$quest_container" 8080/tcp)"
node --input-type=module - "$quest_address" <<'JS'
import {setTimeout} from 'node:timers/promises';
const address=process.argv[2];
if(!/^127\.0\.0\.1:\d+$/.test(address)) throw new Error('Expected loopback-only port');
let healthy=false;
for(let i=0;i<30;i++) {
 try {
  const response=await fetch(`http://${address}/healthz`,{signal:AbortSignal.timeout(2000)});
  healthy=response.ok&&(await response.json()).status==='ok';
  if(healthy)break;
 } catch {}
 await setTimeout(1000);
}
if(!healthy)throw new Error('Container did not become healthy');
for(const path of ['/','/version.json']) {
 const response=await fetch(`http://${address}${path}`,{signal:AbortSignal.timeout(5000)});
 if(!response.ok)throw new Error(`HTTP smoke failed: ${path}`);
 if(path==='/version.json'&&(await response.json()).commit!=='local-runtime-verification')throw new Error('Unexpected build');
}
console.log('PASS: real container HTTP health/index/version. This image is a local test artifact.');
JS
docker build --tag "$quest_lab_image" practice/week-one
docker run --rm --init --network none --read-only --cap-drop ALL \
  --security-opt no-new-privileges --pids-limit 64 --memory 128m --cpus 1 \
  --tmpfs /work:rw,nosuid,nodev,exec,size=16m,mode=1777 \
  --entrypoint bash "$quest_lab_image" /opt/quest/smoke.sh
print 'PASS: Terraform validate/mock tests, application container and Linux lab completed.'
print 'Это локальная проверка. Реальный AWS plan/deployment ещё не выполнялись.'
