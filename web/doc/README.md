# CV Page

Одностраничное резюме PHP / Laravel-разработчика. Сайт на React, TypeScript и Vite: два языка (RU / EN), печать в PDF, контакты, навыки, опыт и проекты.

Текст и контакты лежат в `src/data/cv.ts`. Вёрстка — в `src/App.tsx` и `src/App.css`.

## Требования

- Node.js 22
- npm

## Запуск

Из каталога `web`:

```bash
npm ci
npm run dev
```

Vite поднимет локальный сервер и выведет адрес в терминале (обычно http://localhost:5173).

## Сборка

```bash
npm run build
npm run preview
```

`build` проверяет типы (`tsc -b`) и собирает статику в `dist/`. `preview` отдаёт эту сборку локально.

Для GitHub Pages базовый путь — `/CV/`. Локально используется `/`. Путь задаётся в `vite.config.ts` переменной `GITHUB_PAGES=true` (так же делает workflow `.github/workflows/deploy-pages.yml` при пуше в `main`).

## Прочее

```bash
npm run lint
```
