# Git Workflow для BZRMarketis

## Начало работы

### Клонирование репозитория

```bash
git clone <repository-url>
cd BZRMarketisSite/backend
```

### Первоначальная настройка

```bash
# Установка имени и email (если не настроено глобально)
git config user.name "Your Name"
git config user.email "your.email@example.com"

# Проверка настроек
git config --list
```

---

## Основные команды

### Проверка статуса

```bash
# Показать статус рабочей директории
git status

# Показать краткий статус
git status -s

# Показать изменения в файлах
git diff

# Показать изменения в staged файлах
git diff --staged
```

### Добавление и коммиты

```bash
# Добавить конкретный файл
git add path/to/file.php

# Добавить все изменения
git add .

# Добавить интерактивно (выбрать части файлов)
git add -p

# Создать коммит
git commit -m "Описание изменений"

# Добавить и закоммитить в одну команду
git commit -am "Описание изменений"

# Изменить последний коммит
git commit --amend

# Изменить последний коммит без изменения сообщения
git commit --amend --no-edit
```

### Ветки

```bash
# Показать все локальные ветки
git branch

# Показать все ветки (локальные и удалённые)
git branch -a

# Создать новую ветку
git branch feature/new-feature

# Создать и переключиться на новую ветку
git checkout -b feature/new-feature

# Переключиться на ветку
git checkout main

# Удалить локальную ветку
git branch -d feature/old-feature

# Удалить локальную ветку (принудительно)
git branch -D feature/old-feature

# Удалить удалённую ветку
git push origin --delete feature/old-feature

# Переименовать ветку
git branch -m old-name new-name
```

### Push и Pull

```bash
# Отправить ветку на удалённый репозиторий
git push origin feature/new-feature

# Отправить все ветки
git push origin --all

# Получить изменения с удалённого репозитория
git pull origin main

# Получить изменения без слияния (fetch + merge)
git fetch origin

# Получить изменения и перебазировать
git pull --rebase origin main
```

---

## Workflow для разработки

### 1. Создание новой фичи

```bash
# Убедитесь, что вы на main и она актуальна
git checkout main
git pull origin main

# Создайте новую ветку для фичи
git checkout -b feature/user-authentication

# Работайте над фичей
# ... редактируйте файлы ...

# Проверьте статус
git status

# Добавьте изменения
git add .

# Создайте коммит
git commit -m "feat: add user authentication"
```

### 2. Отправка на удалённый репозиторий

```bash
# Отправьте ветку
git push origin feature/user-authentication

# Если ветка уже существует и вы добавили коммиты
git push origin feature/user-authentication
```

### 3. Создание Pull Request

На GitHub/GitLab:
1. Перейдите в репозиторий
2. Нажмите "New Pull Request" или "Merge Request"
3. Выберите вашу ветку и целевую ветку (обычно `main`)
4. Добавьте описание изменений
5. Запросите review у коллег

### 4. Слияние в main

После одобрения PR:

```bash
# Переключитесь на main
git checkout main

# Получите последние изменения
git pull origin main

# Удалите локальную ветку фичи
git branch -d feature/user-authentication

# Удалите удалённую ветку фичи
git push origin --delete feature/user-authentication
```

---

## Соглашение о коммитах (Conventional Commits)

Используйте следующий формат для сообщений коммитов:

```
<type>(<scope>): <subject>

<body>

<footer>
```

### Типы коммитов

| Тип | Описание |
|---|---|
| `feat` | Новая фича |
| `fix` | Исправление ошибки |
| `docs` | Изменения в документации |
| `style` | Форматирование кода (без логических изменений) |
| `refactor` | Рефакторинг кода |
| `perf` | Улучшение производительности |
| `test` | Добавление или изменение тестов |
| `chore` | Изменения в конфигурации, зависимостях |
| `ci` | Изменения в CI/CD |

### Примеры

```bash
# Новая фича
git commit -m "feat(auth): add JWT authentication"

# Исправление ошибки
git commit -m "fix(page): fix search query parsing"

# Рефакторинг
git commit -m "refactor(repository): extract database logic"

# Тесты
git commit -m "test(api): add feature tests for page controller"

# Документация
git commit -m "docs: add git workflow guide"
```

---

## Работа с конфликтами

### Когда возникает конфликт

```bash
# При pull или merge
git pull origin main
# или
git merge feature/other-feature
```

### Разрешение конфликта

1. Откройте файл с конфликтом
2. Найдите маркеры конфликта:
   ```
   <<<<<<< HEAD
   ваш код
   =======
   код из другой ветки
   >>>>>>> feature/other-feature
   ```
3. Отредактируйте файл, оставив нужный код
4. Удалите маркеры конфликта
5. Добавьте и закоммитьте:
   ```bash
   git add .
   git commit -m "resolve: merge conflicts"
   ```

### Отмена merge

```bash
# Отменить merge до его завершения
git merge --abort

# Отменить уже выполненный merge
git revert -m 1 <commit-hash>
```

---

## Полезные команды

### История коммитов

```bash
# Показать историю коммитов
git log

# Показать историю в одну строку
git log --oneline

# Показать последние 10 коммитов
git log -10

# Показать историю с графиком ветвей
git log --graph --oneline --all

# Показать историю конкретного файла
git log -- path/to/file.php

# Показать изменения в конкретном коммите
git show <commit-hash>
```

### Отмена изменений

```bash
# Отменить изменения в файле (вернуть из последнего коммита)
git checkout -- path/to/file.php

# Отменить все изменения в рабочей директории
git checkout -- .

# Удалить неотслеживаемые файлы
git clean -fd

# Отменить последний коммит (сохранить изменения)
git reset --soft HEAD~1

# Отменить последний коммит (удалить изменения)
git reset --hard HEAD~1

# Отменить коммит, создав новый коммит отмены
git revert <commit-hash>
```

### Поиск

```bash
# Найти коммит, который добавил строку
git log -S "search string" --oneline

# Найти коммит по сообщению
git log --grep="search pattern" --oneline

# Найти коммит по автору
git log --author="Author Name" --oneline
```

### Stash (временное сохранение)

```bash
# Сохранить текущие изменения
git stash

# Показать список сохранённых изменений
git stash list

# Применить последние сохранённые изменения
git stash pop

# Применить конкретные сохранённые изменения
git stash apply stash@{0}

# Удалить сохранённые изменения
git stash drop stash@{0}

# Удалить все сохранённые изменения
git stash clear
```

---

## Ветвление по типам

### Структура веток

```
main                          # Продакшн-ветка
├── develop                   # Ветка разработки
│   ├── feature/auth          # Новые фичи
│   ├── feature/api-v2
│   ├── bugfix/search-issue   # Исправления ошибок
│   └── hotfix/critical-bug   # Критические исправления
```

### Типы веток

| Тип | Префикс | Описание |
|---|---|---|
| Feature | `feature/` | Новая функциональность |
| Bugfix | `bugfix/` | Исправление ошибки |
| Hotfix | `hotfix/` | Критическое исправление для продакшна |
| Refactor | `refactor/` | Рефакторинг кода |
| Test | `test/` | Добавление тестов |
| Docs | `docs/` | Изменения в документации |

### Примеры имён веток

```bash
feature/user-authentication
feature/api-versioning
bugfix/page-search-filter
hotfix/critical-security-issue
refactor/repository-pattern
test/page-controller-tests
docs/git-workflow
```

---

## Правила для коммитов

1. **Одна логическая единица на коммит** — не смешивайте разные изменения
2. **Описательное сообщение** — объясните, что и почему вы изменили
3. **Используйте Conventional Commits** — следуйте формату
4. **Не коммитьте отладочный код** — удалите `console.log`, `dd()` и т.д.
5. **Не коммитьте конфиденциальные данные** — используйте `.env` для секретов
6. **Проверьте перед коммитом** — запустите тесты и линтер

---

## Полезные алиасы

Добавьте в `.gitconfig`:

```bash
git config --global alias.st status
git config --global alias.co checkout
git config --global alias.br branch
git config --global alias.ci commit
git config --global alias.unstage 'reset HEAD --'
git config --global alias.last 'log -1 HEAD'
git config --global alias.visual 'log --graph --oneline --all'
```

Использование:
```bash
git st          # вместо git status
git co main     # вместо git checkout main
git ci -m "msg" # вместо git commit -m "msg"
```

---

## Ссылки

- [Git Documentation](https://git-scm.com/doc)
- [Conventional Commits](https://www.conventionalcommits.org/)
- [GitHub Flow](https://guides.github.com/introduction/flow/)
- [Git Cheat Sheet](https://github.github.com/training-kit/downloads/github-git-cheat-sheet.pdf)
