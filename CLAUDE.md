# CLAUDE.md

Основные правила проекта находятся в `AGENTS.md`. Они обязательны и подключаются здесь целиком:

@AGENTS.md

Ниже дана справка по устройству кода. Если она расходится с `AGENTS.md`, верен `AGENTS.md`.

## Порядок работы

1. В начале задачи прочитай `docs/STATUS.md` (свежие записи сверху) и `docs/DECISIONS.md` (решения по датам, свежие сверху; более позднее решение отменяет более раннее).
2. Перед задачами по бренду и содержимому прочитай `docs/research/README.md`. Первоисточники лежат в `D:\tekhnikym\input`, извлечённые тексты — в `docs/research/extracted/`.
3. После существенного изменения добавь датированную запись в начало `docs/STATUS.md`: что сделано, что проверено, что не проверено. Решения пользователя записывай в `docs/DECISIONS.md`, использованные материалы — в `docs/ASSETS.md`, изменения карты — в `docs/MAP.md`.

## Команды

```sh
npm run dev        # сервер разработки, http://localhost:3000
npm run lint       # ESLint (eslint-config-next: core-web-vitals + typescript)
npm run typecheck  # tsc --noEmit
npm run build      # production-сборка
```

В PowerShell используй `npm.cmd`. Тестов в проекте нет.

## Стек

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 (через `@tailwindcss/postcss`, без `tailwind.config`), `three` для WebGL-эффектов. Алиас `@/*` → `src/*`.

## Структура

- `src/app/layout.tsx` — подключение шрифтов через `next/font/local` (`--font-tehnikum`, `--font-courier-new`), `PageLoader` и `CookieNotice`.
- `src/app/globals.css` — импорт Tailwind, тема `@theme` (цвета `brand-red`, `brand-ink`, `brand-grey`, отступ `page-gutter`, анимации) и сопоставление шрифтов `font-brand` / `font-brand-mono`. Полосы прокрутки скрыты глобально.
- `src/app/page.tsx` → `HomePresentation`: главная устроена как полноэкранная презентация из слайдов (`hero`, `gallery`, `events`, `franchise`, `partners`, `footer`). Слайды переключаются сменой прозрачности, у каждого есть якорь; неизвестный якорь (в том числе старый `#about`) ведёт на `hero`.
- `src/components/HomePresentation/` — управление слайдами (колесо, клавиши, свайпы, история), окно подробностей (событие или франшиза) и окно контактов. Плавные открытие и закрытие окон — хук `src/lib/use-fade-dialog.ts`.
- `src/components/MosaicIllustration/` — мозаика в hero на three.js: фрагменты иллюстрации `public/images/mosaic/illustration.png` по контурам `public/images/mosaic/pieces.json` (собираются `scripts/mosaic-mask.cjs`) разлетаются и под курсором собираются; второй проход размывает всё вне пятна фокуса. Работает от 640 px; на телефонах hero показывает анимацию кухни. `config.ts` — общие параметры, `shaders.ts` — GLSL, `simulation.ts` — геометрия и физика на CPU. Область курсора задаёт родитель с `data-motion-area`.
- `src/components/*` — секции (`Hero`, `Gallery`, `Events`, `Franchise` с `FranchiseDetails` и `ContactDialog`, `Partners`, `ClosingSlide`), `Header`, `ArrowLink`, `CookieNotice`. Каждый компонент лежит в своей папке.
- `src/components/ui/` — общие примитивы слайдов: `MovingBackground` (фон с параллаксом), `PhotoShade` (затемнение фото), `CornerShade` (затемнение угла), `SlideText` (`SlideTitle`, `SlideLead`), `ActionButton`/`ActionLink` (красная кнопка), `CausticBackground`, `CloseIcon`. Новые повторяющиеся элементы выноси сюда.
- `src/app/map/` + `src/components/BistroMap/` — страница «Выбрать бистро». MapLibre не входит в npm-зависимости: SDK загружается в браузере с unpkg через `public/scripts/maplibre-loader.js`, версия задана в `src/lib/maplibre-browser.ts` (`MAPLIBRE_VERSION`). Подложка — OpenFreeMap Positron. Подробности — в `docs/MAP.md`.
- `src/app/legal/[document]/` — страницы-заготовки юридических документов (noindex). Тексты лежат в `src/data/*.ts`. `/legal/privacy-policy` перенаправляется в `next.config.ts`.
- `src/data/` — содержимое сайта: `bistros.ts` (локации; телефоны и часы указаны только там, где их дал пользователь), `map-points.ts`, `map-cities.ts`, `events.ts`, `gallery.ts`, `navigation.ts`, `legal.ts`. Комментарии в файлах фиксируют источник данных; при правке сохраняй их и не дополняй данные догадками.
- `src/lib/reveal-text.ts` — общая анимация последовательного появления текста.
- `public/brand/` — оригинальные SVG логотипа и городов. `public/images/` — производные WebP; как они получены, описано в `docs/ASSETS.md`.
- `scripts/` — разовые Node-скрипты подготовки ассетов (например, `mosaic-mask.cjs` на `sharp`). `sharp` не указан в `package.json`, он доступен транзитивно через Next.

## Особенности

- Учитывай `prefers-reduced-motion`: в существующих эффектах движение при этом отключается.
- Визуальную проверку в браузере агенты обычно не проводят. Если её не было, прямо пиши об этом в отчёте и в `docs/STATUS.md`.
- Не вноси в публичные `public/` и `src/` внутренние документы и извлечения из `docs/research/`.
