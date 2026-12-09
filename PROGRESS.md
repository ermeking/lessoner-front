# Прогресс: edu-web

Обновляется после каждой задачи. Источник задач — `docs/ROADMAP-FRONTEND.md`.

## Текущая веха
Порядок работ с 09.12.2026: сначала сценарий «гость читает урок и решает задание», затем аккаунты. См. «Порядок работ» в `docs/ROADMAP-FRONTEND.md`.

## В работе
—

## Завершено
- **WEB-02 · API-клиент и Kubb** — 2026-12-09. Kubb 5 (`kubb.config.ts`, `pnpm api:gen`, код в `src/gen`: типы, zod-схемы, функции, хуки TanStack Query). Свой клиент `src/lib/api/client.ts`: в браузере — тот же origin и `credentials: 'include'`, на сервере — `API_INTERNAL_URL` и кука из `withSession()`. Ошибки — `ApiError { status, code, details }`. `QueryProvider` в корневом layout, rewrites `/api/*` → API в dev. Проверено вживую на dev-странице `/[locale]/dev/api`: health на сервере и через хук, 404 → `ApiError NOT_FOUND`. Юнит-тесты клиента и ошибок.
- **WEB-01 · Каркас edu-web** — 2026-09-15. Next.js 16 (App Router, Turbopack) + TypeScript strict + Tailwind v4 + shadcn/ui (Radix, Nova, lucide-react); next-intl (ru/ky/en, `localePrefix: always`, откат на ru через `getMessageFallback` с предупреждением в dev); тема через next-themes (переключатель в шапке, запоминается); шапка/подвал с переключателями языка и темы и кнопкой «Войти»; шрифты Noto Sans + JetBrains Mono через `next/font/google` (подтверждена поддержка ө/ү/ң на `/[locale]/dev/fonts`, доступна только в dev); Vitest + Playwright (проекты desktop и mobile-375) настроены и зелёные; ESLint + Prettier; Dockerfile (`output: 'standalone'`) и CI (`lint`, `typecheck`, `test`, `build` на push/PR; e2e — отдельный workflow по `workflow_dispatch`).

## Принятые решения
- **WEB-02: Kubb 5, а не 4.** В пятой версии `plugin-oas` заменён адаптером `@kubb/adapter-oas`, конфиг берётся из мета-пакета `kubb`. Роадмап писался под четвёртую — обновил стек в `docs/ARCHITECTURE-FRONTEND.md`.
- **WEB-02: кука сессии на сервере передаётся полем `sessionCookie`.** Сгенерированные функции запрещают свои заголовки (`headers?: never`), а `client.ts` общий с браузером и не может импортировать `next/headers`. Поэтому `withSession()` из `src/lib/api/server.ts` (`server-only`) читает `sid` и отдаёт `{ sessionCookie, cache: 'no-store' }`, а клиент на сервере ставит заголовок `Cookie`. Для кешируемых страниц — `publicFetch` (`revalidate: 60`, без куки).
- **WEB-02: `returnType: 'plain'`.** Функции возвращают `{ data, error, response }`; на сервере берётся `.data`, хуки сами читают `data`.
- **WEB-02: при `pnpm api:gen` можно указать сохранённую спецификацию** через `OPENAPI_URL=<путь>` — удобно, когда API не запущен.
- **09.12.2026: ветка `main` создана** из `task/WEB-01` (раньше в репозитории её не было), CI на ней зелёный. `EXECUTION-FRONTEND.md` перенесён в `docs/`.
- **09.12.2026: порядок работ изменён владельцем** — каталог, урок и раннер раньше аккаунтов; WEB-09 делается в два захода.
- **09.12.2026: слияние PR** — агент сливает сам при зелёном CI, кроме раннера, входа и ослабления санитизации (`docs/EXECUTION-FRONTEND.md`, «Слияние PR»).
- **Next.js 16, не 15.** `create-next-app@latest` установил 16.3.5 — она вышла позже базы знаний агента. Ключевое отличие: файл `middleware.ts` переименован в `proxy.ts` (сама функция осталась прежней, next-intl продолжает работать как есть). Использован `proxy.ts` — актуальная конвенция. `next lint` в v16 удалён — скрипт `lint` в `package.json` вызывает `eslint .` напрямую.
- **Тексты на `/dev/fonts` — не через next-intl.** Страница служебная (видна только при `NODE_ENV=development`, в проде `notFound()`) и не часть продуктового интерфейса, поэтому статичные строки на английском оставлены как есть, в отличие от общего правила «никаких строк в JSX». Дальнейшие dev-страницы (markdown — WEB-04, runner — WEB-08) можно вести так же.
- **Логотип-заглушка — только иконка.** Название продукта ещё не выбрано (`platform-concept.md`, раздел 11), поэтому в шапке иконка `GraduationCap` без текста бренда, а не выдуманное название.
- **Навигация в шапке пока пустая.** У платформы ещё нет страниц каталога (WEB-05), поэтому вместо пустого декоративного `<nav>` в разметке — просто спейсер; реальные пункты меню добавятся вместе со страницами.
- **`@types/node` поднят до `^22`** (вместо `^20` от `create-next-app`) — этого требует peer-зависимость `vitest@5`, и версия соответствует установленному Node 22.

## Вопросы владельцу
- Сделать `main` веткой по умолчанию: GitHub → Settings → General → Default branch (у агента нет доступа к настройкам репозитория).

## Замечено по пути
- **У бэкенда в `.env.example` стоит `APP_URL=http://localhost:5173`, а сайт работает на `:3001`.** Пока проверки `Origin` нет, это ни на что не влияет, но в API-03 (`OriginMiddleware`) изменяющие запросы из dev-сайта будут получать 403. Нужно поменять на `http://localhost:3001` в API-03.
- В dev-консоли браузера при каждой навигации появляется предупреждение React 19.2 «Encountered a script tag while rendering React component» — источник не наш код, а сам пакет `next-themes` (использует `<script dangerouslySetInnerHTML>` для анти-FOUC инъекции темы до гидратации). Функциональность не страдает, но стоит последить за апдейтами `next-themes` на случай, если авторы поправят под React 19.2.
