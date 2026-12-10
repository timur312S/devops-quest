#!/bin/zsh
# Start the reviewed static build. No install, Docker, or AWS operations.
cd -- "${0:A:h}" || exit 1
quest_node="$(command -v node 2>/dev/null)"
if [[ ! -x "$quest_node" && -x /opt/homebrew/bin/node ]]; then
  quest_node=/opt/homebrew/bin/node
fi
if [[ ! -x "$quest_node" ]]; then
  print 'Нужен Node.js. Установи Node.js LTS и запусти этот файл снова.'
  exit 1
fi
if [[ ! -f dist/index.html ]]; then
  print 'Готовая сборка не найдена. Из корня проекта выполни npm ci, затем npm run build.'
  exit 1
fi
print 'DevOps Quest — локальный запуск'
print 'Открой http://127.0.0.1:8080/ в браузере.'
print 'Оставь это окно открытым. Остановить сервер: Control+C.'
print 'Если порт уже занят, приложение может работать в другом окне Terminal.'
exec "$quest_node" scripts/serve.mjs
