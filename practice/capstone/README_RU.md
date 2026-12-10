# Итоговый локальный проект: release, rollback и восстановление данных

Учебная реализация на Python stdlib и SQLite, не production-шаблон. Это реальный HTTP-сервер, реальные запросы и база. Требуется Python 3 и curl, нет пакетов pip, AWS или платных API. Сервер слушает только 127.0.0.1. Авторизации, HTTPS и промышленного управления конкурентным восстановлением здесь нет.

Все команды — Terminal из корня devops-quest. В первом окне:

```sh
python3 practice/capstone/app.py serve
```

Вывод содержит `sessionFile` и URL с портом (обычно 8093). Сохрани точный путь как SESSION. Если порт занят, запусти с динамическим портом:

```sh
QUEST_CAPSTONE_PORT=0 python3 practice/capstone/app.py serve
```

Во втором окне подставляй фактический порт вместо 8093. Кавычки вокруг SESSION обязательны, если путь содержит пробелы.

```sh
curl -i http://127.0.0.1:8093/healthz
curl -i -H 'Content-Type: application/json' \
  --data '{"name":"training-record"}' \
  http://127.0.0.1:8093/records
curl -i http://127.0.0.1:8093/records
python3 practice/capstone/app.py backup "SESSION"
```

`-i` показывает HTTP status и headers; `-H` задаёт формат тела; `--data` отправляет POST. Health отвечает 200, POST — 201, GET содержит сохранённую запись. backup использует SQLite backup API для собственной учебной базы. PASS без сравнения содержимого ещё не доказывает восстановление.

```sh
python3 practice/capstone/app.py release "SESSION"
curl -i http://127.0.0.1:8093/healthz
curl -i -H 'Content-Type: application/json' \
  --data '{"name":"after-release"}' \
  http://127.0.0.1:8093/records
```

Учебный release v2 намеренно ломает запись: POST даёт 503, health остаётся 200. Определи, какую проверку надо добавить к release gate. Сохрани наблюдения, затем:

```sh
python3 practice/capstone/app.py rollback "SESSION"
python3 practice/capstone/app.py simulate-data-loss "SESSION"
curl -i http://127.0.0.1:8093/records
python3 practice/capstone/app.py restore "SESSION"
curl -i http://127.0.0.1:8093/records
```

rollback возвращает v1, но сам не восстанавливает удалённые записи. simulate-data-loss удаляет записи только из базы отмеченной учебной сессии. restore возвращает backup; сравни контрольную запись и проверь новую запись после восстановления. Выполняй восстановление без параллельных запросов. В реальной системе сначала останови writers и разработай согласованную процедуру восстановления. Завершение сервера — Control+C; данные собственной сессии останутся в напечатанной временной папке до очистки ОС.

Проверка эталонного полного сценария:

```sh
python3 practice/capstone/app.py verify
```

Она запускает отдельный сервер на динамическом порту, выполняет HTTP-запросы и сравнивает данные до/после restore. Созданная ею среда удаляется автоматически. Это проверка реализации, не независимая оценка навыка студента.

Итоговый рассказ: проблема → гипотеза → наблюдение → ограниченная правка → повторная проверка → оставшийся риск. Раздели rollback кода и recovery данных. Для интервью честно скажи: “In my local training project, I reproduced a write failure, rolled back the release, and verified a data restore.”
