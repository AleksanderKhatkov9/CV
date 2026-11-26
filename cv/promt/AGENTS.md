# Агенты CV

Три роли и пайплайн оценки кандидата. Язык: **русский**.

## Роли

| Роль | Файл | Артефакт |
|------|------|----------|
| Аналитик резюме | [`.cursor/agents/01-resume-analyst.md`](.cursor/agents/01-resume-analyst.md) | `outputs/01-resume-profile.md` |
| Рекрутер (10 лет) | [`.cursor/agents/02-recruiter.md`](.cursor/agents/02-recruiter.md) | `outputs/02-recruiter-assessment.md` |
| Владелец бизнеса | [`.cursor/agents/03-business-owner.md`](.cursor/agents/03-business-owner.md) | `outputs/03-hire-decision.md` |

## Полный пайплайн

Скажи в чате:

```text
Прогони пайплайн по cv/CV Hatkov.pdf
```

Опционально добавь вакансию и контекст бизнеса (продукт, бюджет, срочность).

Агент применит skill/rule `cv-pipeline` и выполнит шаги 1 → 2 → 3, сохранив три файла в `outputs/`.

## Одна роль

```text
Работай как аналитик резюме по cv/CV Hatkov.pdf
Работай как рекрутер по outputs/01-resume-profile.md
Работай как владелец бизнеса по outputs/01 и 02
```

## Оркестрация

- Правило: [`.cursor/rules/cv-pipeline.mdc`](.cursor/rules/cv-pipeline.mdc)
- Skill: [`.cursor/skills/cv-pipeline/SKILL.md`](.cursor/skills/cv-pipeline/SKILL.md)

## Исходные резюме

Клади PDF/текст в `cv/`. Результаты — только в `outputs/`.
