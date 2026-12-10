# Самостоятельная практика Git, Bash, Python и SQL

Нужны Python 3, Git и Bash. Все команды запускаются в Terminal из корня проекта. Среда — Mac/Linux; облако, sudo, Docker и установка Python-пакетов не нужны. Данные учебные. Не выполняй задания внутри другого рабочего репозитория.

## Python: написать исправление самостоятельно

```sh
python3 practice/automation/lab.py prepare
```

Сохрани напечатанный абсолютный путь как WORKSPACE. В созданной папке есть `report.py`, корректный `services.json`, некорректный JSON и неверный тип поля. Открой `report.py` в редакторе. Исправь `summarize`: принимать только список объектов, проверять boolean `ready`, считать только True. Пустой список должен дать ноль. Строка `"yes"` не является boolean. Ошибка входа должна дать stderr и exit 2.

```sh
python3 practice/automation/lab.py check "WORKSPACE"
```

Замени WORKSPACE точным путём. Проверка действительно запускает выбранный `report.py` в отдельном процессе. Сначала увидишь FAIL на корректном входе и неверном типе; после исправления все четыре проверки должны дать PASS. Добавь собственные проверки для пустого списка, отсутствующего `ready` и числа вместо объекта. Сравни поведение с контрактом, а не только с существующими тестами.

## Git: три состояния и отмена

В отдельной новой папке, созданной тобой для этого упражнения:

```sh
mkdir git-training
cd git-training
git init -b main
printf 'version 1\n' > version.txt
git add version.txt
printf 'version 2\n' > version.txt
git diff
git diff --cached
```

`mkdir` создаёт папку и остановится с ошибкой, если она уже есть. Выбери другое имя, сохранив существующие данные. `git init -b main` создаёт только локальную историю с именем ветки main. `printf` пишет учебный файл; запускай его только в новой папке. `git add` копирует выбранное содержимое в index. Первый diff сравнивает рабочую версию с index; второй — index с HEAD (для первого commit покажет добавление). Предскажи, какая версия войдёт в commit.

```sh
git -c user.name=Training \
  -c user.email=training@example.invalid \
  commit -m "Practice snapshot"
git show HEAD:version.txt
git status --short
```

`-c` задаёт имя только для этой команды, глобальные настройки не меняются. `git show` должен показать version 1, а status — оставшееся рабочее изменение. Вернись в корень приложения перед следующим упражнением. В собственном репозитории потренируй branch → commit → merge conflict → разрешение, затем `git revert` отдельного commit. Не используй reset --hard для чужого проекта.

## Bash: аргументы и ошибка pipeline

```sh
bash -c 'set -- "my project/input.json"; printf "%s|%s\n" "$#" "$1"'
bash -c 'set -o pipefail; false | cat'
echo $?
```

Bash запускает изолированный дочерний shell. Первая команда должна вывести `1|my project/input.json`: пробел остаётся частью одного аргумента. Вторая намеренно завершается ненулевым кодом: pipefail делает видимым сбой `false`. `echo $?` вводи сразу после второй команды. Затем сравни без pipefail. Объясни, почему успешный последний процесс не доказывает успех всей операции.

## SQLite: JOIN и rollback

Запусти `python3` и вводи по строке:

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript(
    "CREATE TABLE users(id INTEGER PRIMARY KEY,name TEXT);"
    "CREATE TABLE orders(user_id INTEGER,amount INTEGER);"
    "INSERT INTO users VALUES(1,'A');"
    "INSERT INTO orders VALUES(1,10);"
)
db.commit()
query = (
    "SELECT name,amount FROM users JOIN orders "
    "ON users.id=orders.user_id"
)
print(db.execute(query).fetchall())
db.execute("UPDATE orders SET amount=999")
db.rollback()
print(db.execute("SELECT amount FROM orders").fetchall())
db.close()
```

Среда — Python REPL. `:memory:` создаёт временную базу только в памяти процесса. Ожидай `[('A', 10)]` и `[(10,)]`: JOIN связывает строки по ключу, rollback отменяет незакоммиченную запись. После выхода база исчезнет. Добавь пользователя без заказа и сравни JOIN с LEFT JOIN. Сначала предскажи число строк.

## Проверка самого комплекта

```sh
python3 practice/automation/lab.py verify
```

Она проверяет, что стартовый Python-код ошибается, а эталон проходит тесты; затем реально выполняет Git commit/branch/revert/merge conflict, Bash и SQLite backup/restore в собственной временной папке и удаляет её. PASS подтверждает работу комплекта на этой машине. Он не подтверждает, что ты самостоятельно выполнил упражнения. Объяснение и перенос на новое условие оценивай отдельно.
