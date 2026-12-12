# Три тренировочных интервью об одном проекте

Это **вымышленные учебные беседы**, а не биография читателя. Все три роли
обсуждают один и тот же локальный capstone: Python HTTP-сервис, SQLite,
проверки health/read/write, управляемый отказ выпуска, rollback и restore.
Сценарий — `practice/capstone/app.py`; самостоятельная защита —
`practice/capstone/final-assessment.md`.

Общие факты: учебный v2 возвращает 503 на запись, хотя health остаётся 200;
rollback возвращает v1; отдельный restore возвращает данные выбранной копии.
Записи после момента backup в эту копию не входят. AWS, Kubernetes,
production-пользователи и показатели бизнеса в этом lab не проверялись.

## Как заниматься

Проходи беседы по порядку: сначала механизм, затем взаимодействие с
разработчиком, затем решение для руководителя. На каждую — 15–20 минут.
Один человек читает только вопрос и уточнение, второй отвечает без образца.
В одиночку запиши 45–90 секунд ответа и затем сравни его с критериями.

Ответы ниже намеренно используют **I would** — «я бы»: это предложенное
решение сценария. После собственного выполнения можно сказать **I checked**
или **I restored**, но только для реально выполненного действия. Не переноси
учебный ответ в резюме как чужую production-историю.

Для каждого ответа разделяй техническую мысль и английский. Достаточно
простых предложений; красивый акцент не заменяет причинную связь.

## 1. DevOps engineer: механизм и диагностика

### 1. С чего начать

**Question:** A release is complete, but users cannot create records. Where would you start?

**Перевод:** Выпуск завершён, но пользователи не могут создавать записи. С чего ты начнёшь?

**Sample answer:** I would first reproduce the exact write request and save the status and response body. Then I would check the running version and compare read and write behavior. A successful pipeline or health check does not prove that the write operation works.

**Перевод ответа:** Сначала я повторил бы точный запрос записи и сохранил статус и тело ответа. Затем проверил бы работающую версию и сравнил чтение с записью. Успешный pipeline или health check не доказывает, что запись работает.

**Follow-up:** What would make you change your first hypothesis? — Что заставит тебя изменить первую гипотезу?

**Критерий:** Названы операция, наблюдение и сравнение. Ответ не начинается со случайного restart.

### 2. Что означает health 200

**Question:** The health endpoint returns 200. Why could writes still fail?

**Перевод:** Health endpoint возвращает 200. Почему запись всё ещё может не работать?

**Sample answer:** In this training app, the health handler does not test a database write. The write request follows a separate path and checks the release configuration. I would test that path directly. In another application, I would first check what its health endpoint actually measures.

**Перевод ответа:** В этом учебном приложении health handler не проверяет запись в базу. Запрос записи идёт по отдельному пути и проверяет конфигурацию выпуска. Я проверил бы именно этот путь. В другом приложении сначала выяснил бы, что действительно измеряет его health endpoint.

**Follow-up:** Would every 503 mean a bad release? — Любой 503 означает неудачный выпуск?

**Критерий:** Объяснён конкретный механизм lab; локальный вывод не объявлен универсальным правилом HTTP.

### 3. Как выбрать действие

**Question:** What would you check before rolling back?

**Перевод:** Что ты проверишь перед rollback?

**Sample answer:** I would confirm the current version, the timing of the failure, and the affected operation. I would check whether the previous version can safely use the current data. In this lab, rollback changes the release configuration. I would then repeat the failed write and read the new record back.

**Перевод ответа:** Я подтвердил бы текущую версию, время появления отказа и затронутую операцию. Проверил бы, может ли предыдущая версия безопасно работать с текущими данными. В этом lab rollback меняет конфигурацию выпуска. После этого я повторил бы неудавшуюся запись и прочитал новую запись обратно.

**Follow-up:** What if a database migration is not backward compatible? — А если миграция базы несовместима со старой версией?

**Критерий:** Действие соответствует гипотезе; совместимость данных названа отдельным условием, а не «rollback всегда безопасен».

### 4. Как восстановить данные

**Question:** The old records are missing after the application is working again. What would you do?

**Перевод:** Приложение снова работает, но старых записей нет. Что ты сделаешь?

**Sample answer:** I would treat this as a separate data problem. I would identify the backup and its point in time, then plan the restore. In this lab I would avoid parallel writes during recovery. After restoring, I would compare the expected records and test a new write. Rollback alone does not bring deleted rows back.

**Перевод ответа:** Я рассматривал бы это как отдельную проблему данных. Определил бы резервную копию и момент, которому она соответствует, затем спланировал восстановление. В этом lab я исключил бы параллельные записи на время восстановления. После restore сравнил бы ожидаемые записи и проверил новую запись. Один rollback не возвращает удалённые строки.

**Follow-up:** Which records might still be missing? — Каких записей всё ещё может не быть?

**Критерий:** Разделены выпуск и данные; учтён возраст backup; проверка не ограничена сообщением DONE.

### 5. Как обозначить границу опыта

**Question:** What does this project prove, and what does it not prove?

**Перевод:** Что подтверждает этот проект и чего он не подтверждает?

**Sample answer:** After completing the lab, I could show local requests, a reproduced write failure, and recovery checks. That would demonstrate a specific training result. It would not prove production experience, cloud failover, or safe recovery with concurrent users. I would name those limits and choose the next exercise from them.

**Перевод ответа:** После выполнения lab я смог бы показать локальные запросы, воспроизведённый отказ записи и проверки восстановления. Это подтверждало бы конкретный учебный результат. Это не доказывает production-опыт, облачное переключение или безопасное восстановление при конкурентных пользователях. Я обозначил бы эти ограничения и выбрал по ним следующее упражнение.

**Follow-up:** Which limitation would you test next, and why? — Какое ограничение ты проверишь следующим и почему?

**Критерий беседы:** Есть наблюдение → гипотеза → ограниченное действие → повторная проверка. Не назначены неподтверждённые причины и опыт.

## 2. Application developer: контракт, воспроизведение и совместная работа

### 1. Как передать проблему

**Question:** What information would you send me so I can reproduce the failure?

**Перевод:** Какие сведения ты передашь мне, чтобы я мог воспроизвести отказ?

**Sample answer:** I would send the application version, endpoint, method, sanitized request body, and the actual status and response. I would include the expected result and a short sequence to reproduce it. I would remove credentials and personal data. This would help us compare the same operation instead of guessing from different environments.

**Перевод ответа:** Я передал бы версию приложения, endpoint, метод, очищенное от чувствительных данных тело запроса и фактические статус и ответ. Добавил бы ожидаемый результат и короткую последовательность воспроизведения. Удалил бы credentials и персональные данные. Это помогло бы сравнивать одну операцию, а не гадать по разным окружениям.

**Follow-up:** What would you leave out of a public issue? — Что ты не станешь включать в публичный issue?

**Критерий:** Воспроизводимые технические данные и безопасное обращение с чувствительной информацией.

### 2. Где проходит граница входа и сервиса

**Question:** An empty name returns 400. Should we roll back?

**Перевод:** Пустое имя возвращает 400. Нужно ли делать rollback?

**Sample answer:** Not based on that result alone. In this lab, an empty name is invalid input. I would compare it with a valid request and check the API contract. If valid input succeeds, I would explain the validation error to the caller. The earlier release failure was a different case with a different response.

**Перевод ответа:** Не на основании только этого результата. В этом lab пустое имя — некорректный вход. Я сравнил бы его с корректным запросом и проверил контракт API. Если корректный вход работает, объяснил бы вызывающей стороне ошибку валидации. Прежний отказ выпуска — другой случай с другим ответом.

**Follow-up:** What if the documented valid request also returns 400? — А если документированный корректный запрос тоже возвращает 400?

**Критерий:** Статус не подменяет исследование; названы контракт и контрольный запрос.

### 3. Как улучшить проверку выпуска

**Question:** Which check would you add to catch this regression before promotion?

**Перевод:** Какую проверку ты добавишь, чтобы поймать такую регрессию до продвижения выпуска?

**Sample answer:** I would add a write-and-read check in an isolated test environment. It would create a known record, verify the response, and read the record back. I would also define cleanup and test data ownership. A health-only check missed this training failure because it did not exercise the write path.

**Перевод ответа:** Я добавил бы проверку записи и чтения в изолированном тестовом окружении. Она создавала бы известную запись, проверяла ответ и читала запись обратно. Я также определил бы очистку и ответственность за тестовые данные. Проверка только health пропустила этот учебный отказ, потому что не затрагивала путь записи.

**Follow-up:** How would you avoid changing real customer data? — Как избежать изменения настоящих данных клиентов?

**Критерий:** Проверяется пользовательская функция; учтены изоляция, данные и очистка. Не предлагается слепой POST в production.

### 4. Как обсуждать изменение схемы

**Question:** We need a schema change. What would you ask before deployment?

**Перевод:** Нам нужно изменить схему базы. Что ты уточнишь перед deployment?

**Sample answer:** I would ask whether both application versions can use the new schema, how long the migration may take, and what happens if it fails. I would separate code rollback from data recovery. This capstone does not test a real schema migration, so I would treat the migration plan as a new task rather than claim it is already verified.

**Перевод ответа:** Я спросил бы, могут ли обе версии приложения использовать новую схему, сколько может длиться миграция и что произойдёт при её отказе. Разделил бы rollback кода и восстановление данных. Этот capstone не проверяет настоящую миграцию схемы, поэтому я считал бы план миграции новой задачей и не утверждал бы, что он уже проверен.

**Follow-up:** Which part of that plan needs a rehearsal? — Какую часть этого плана нужно отрепетировать?

**Критерий:** Уточнены совместимость и поведение при отказе; сохранены границы реально выполненного lab.

### 5. Как завершить handoff

**Question:** How would you hand this issue back after the fix?

**Перевод:** Как ты передашь результат работы по задаче после исправления?

**Sample answer:** I would summarize the observed cause, the change, and the checks that now pass. I would attach the reproduction steps and name what remains untested. For the next owner, I would suggest one concrete follow-up: add a regression test for writes. I would not call the issue fully resolved if the expected records were still missing.

**Перевод ответа:** Я кратко описал бы наблюдаемую причину, изменение и проверки, которые теперь проходят. Приложил бы шаги воспроизведения и назвал непроверенные части. Следующему ответственному предложил бы конкретное действие: добавить регрессионный тест записи. Я не назвал бы проблему полностью решённой, если ожидаемые записи всё ещё отсутствуют.

**Follow-up:** Who should own the next action? — Кто должен отвечать за следующий шаг?

**Критерий беседы:** Разработчик может повторить проблему, понять контракт и продолжить работу. Есть конкретный handoff, а не только «теперь зелёное».

## 3. Engineering manager: влияние, риск, приоритеты и ответственность

### 1. Как сообщить статус

**Question:** Give me a short update without starting with implementation details.

**Перевод:** Кратко сообщи статус, не начиная с деталей реализации.

**Sample answer:** In this training scenario, reads still work, but users cannot create records after the release. My immediate goal would be to restore writes and verify the data. I would report what is confirmed, what is still uncertain, and the next checkpoint. I do not have measured customer impact from this local project.

**Перевод ответа:** В этом учебном сценарии чтение работает, но после выпуска пользователи не могут создавать записи. Моей ближайшей целью было бы восстановить запись и проверить данные. Я сообщил бы подтверждённые факты, неопределённость и следующую точку проверки. В этом локальном проекте у меня нет измеренного влияния на настоящих клиентов.

**Follow-up:** What information would change your priority? — Какая информация изменит приоритет?

**Критерий:** Статус связан с пользовательской функцией; влияние не выдумано.

### 2. Как выбрать между rollback и новой правкой

**Question:** Why would you choose a rollback instead of a new release?

**Перевод:** Почему ты выберешь rollback, а не новый выпуск с исправлением?

**Sample answer:** I would compare time to restore the function, confidence in the previous version, and data compatibility. A rollback may be the smaller change if the old version is known to work. But I would not choose it automatically. If it cannot use the current data safely, we need another recovery plan and clear ownership.

**Перевод ответа:** Я сравнил бы время до восстановления функции, уверенность в предыдущей версии и совместимость данных. Rollback может быть меньшим изменением, если известно, что старая версия работает. Но я не выбрал бы его автоматически. Если она не может безопасно использовать текущие данные, нужен другой план восстановления и ясная ответственность.

**Follow-up:** Which assumption must be checked first? — Какое допущение нужно проверить первым?

**Критерий:** Есть сравнение вариантов по риску, а не абсолютное правило.

### 3. Как честно говорить о потере данных

**Question:** Can you promise that restoring the backup will recover every record?

**Перевод:** Можешь обещать, что восстановление backup вернёт каждую запись?

**Sample answer:** No. I would first check when the backup was taken and what data it contains. In this lab, a record created after that point is not in the copy. I would state that limit before recovery and compare the expected records afterward. We would need a separate design and tests for a stricter recovery requirement.

**Перевод ответа:** Нет. Сначала я проверил бы, когда сделана копия и какие данные в ней содержатся. В этом lab запись, созданная после этого момента, в копию не входит. Я обозначил бы ограничение до восстановления и сравнил ожидаемые записи после него. Для более строгого требования к восстановлению нужны отдельные архитектура и проверки.

**Follow-up:** Who should agree on acceptable data loss? — Кто должен согласовать допустимую потерю данных?

**Критерий:** Нет обещания нулевой потери; техническое ограничение связано с требованием и его согласованием.

### 4. Как обосновать следующий шаг

**Question:** If you had one day to improve this project, what would you prioritize?

**Перевод:** Если бы у тебя был один день на улучшение проекта, что ты поставишь первым?

**Sample answer:** I would start with a repeatable write-and-read release check because it targets the failure we observed. I would define the expected result and keep the test isolated. Then I would document and rehearse recovery. I would not add a cluster just to make the diagram look more advanced; I would first identify a requirement it solves.

**Перевод ответа:** Я начал бы с повторяемой проверки записи и чтения при выпуске, потому что она направлена на наблюдавшийся отказ. Определил бы ожидаемый результат и изолировал тест. Затем описал бы и отрепетировал восстановление. Я не добавлял бы cluster только ради более сложной схемы; сначала нашёл бы требование, которое он решает.

**Follow-up:** How would you know that the change helped? — Как понять, что изменение помогло?

**Критерий:** Приоритет следует из наблюдения; есть измеримый результат задачи без выдуманного процента улучшения.

### 5. Как говорить об ответственности и развитии

**Question:** What would you own yourself, and when would you ask for help?

**Перевод:** За что ты возьмёшь ответственность сам и когда попросишь помощи?

**Sample answer:** I would own collecting evidence, reproducing the issue in the agreed environment, and keeping the update clear. I would ask for a review before a recovery step that could lose data or affect another team. My experience here is a local training project. I would bring the exact observations and a proposed next step, not pretend to know a production system I have not worked with.

**Перевод ответа:** Я взял бы ответственность за сбор данных, воспроизведение проблемы в согласованной среде и ясные сообщения о статусе. Попросил бы review перед восстановлением, которое может привести к потере данных или затронуть другую команду. Мой опыт здесь — локальный учебный проект. Я принёс бы точные наблюдения и предложенный следующий шаг, а не делал вид, что знаю production-систему, с которой не работал.

**Follow-up:** What would you include in the request for review? — Что ты включишь в запрос на review?

**Критерий беседы:** Видны влияние, ограничения, приоритет, ответственность и момент эскалации. Технические факты совпадают с двумя предыдущими беседами.

## Итог разбора

Для каждого интервью выпиши одну сильную часть и одну конкретную правку.
Например: «Назвал повторный POST, но не проверил чтение записи» — техническая
правка; «Нужно заменить did на would, потому что это только план» — языковая.
Повтори беседу через 3 дня с другим уточнением. Не заучивай ответы дословно:
проверяется способность объяснить тот же механизм при новом условии.

Методика вопросов и диалогов авторская. Факты учебного сценария проверяются
по `practice/capstone/app.py`; ограничения сервера и backup API — по
[Python HTTP server](https://docs.python.org/3/library/http.server.html) и
[SQLite backup](https://docs.python.org/3/library/sqlite3.html#sqlite3.Connection.backup).
