# Деплой Санта-Вселенной — бесплатно и БЕЗ карты

> Render стал требовать карту уже на входе в Blueprint-деплой,
> поэтому основной путь — Cloudflare Pages + Railway (оба без карты).
> Вариант с Render оставлен внизу как запасной.

## Вариант А (основной): Cloudflare Pages + Railway

### А1. Статика: хаб + 12 вариантов → Cloudflare Pages

1. Зарегистрируйся на [dash.cloudflare.com](https://dash.cloudflare.com) (только почта, карты нет).
2. Слева **Workers & Pages** → **Create** → вкладка **Pages** → **Upload assets** (прямая загрузка папки, git не нужен).
3. Назови проект (например `santa-verse`), перетащи в окно **папку `santa-verse/public`** целиком → **Deploy**.
4. Готово: ссылка вида `https://santa-verse.pages.dev`, трафик безлимитный.

### А2. Ковен-сервер (саморегистрация) → Railway

1. Зайди на [railway.com](https://railway.com) через GitHub-аккаунт (карты нет: сначала триал $5 на 30 дней, потом бесплатно $5 кредитов в месяц, сервис спит при простое).
2. **New Project → Deploy from GitHub repo** → выбери `santa-verse`.
3. В настройках сервиса поставь **Root Directory = `server`** (старт сам подхватится из `package.json`: `node server.js`).
4. Во вкладке **Networking** нажми **Generate Domain** — получишь публичную ссылку на ковен.

## Вариант Б (запасной): Render по чертежу — нужна карта

`render.yaml` в корне описывает сразу оба сервиса (статика + Node).
Дашборд → **+ New → Blueprint** → репозиторий `LedTV-oss/santa-verse` → **Apply**

## Старая справка (сервисы и их особенности)

В папке два сервиса из одного репозитория (описан в `render.yaml`):

- **santa-verse** — статика: хаб `public/index.html` + 12 вариантов.
  Бесплатно навсегда, не спит.
- **tayny-satana-coven** — Node-сервер ковенов с саморегистрацией (`server/`).
  Бесплатно 750 часов/мес, без карты. Засыпает после 15 мин тишины,
  просыпается ~за минуту. База `db.json` живёт в памяти инстанса и
  **стирается при рестарте** — для игры на один вечер нормально,
  для долгого хранения нужен внешний Postgres.

## Шаг 1. Залить на GitHub (один раз)

```bash
cd santa-verse
git init -b main
git add .
git commit -m "Santa-verse: hub + 12 variants + coven server"
# создай пустой репозиторий на github.com (без README), потом:
git remote add origin https://github.com/ТВОЙ-НИК/santa-verse.git
git push -u origin main
```

## Шаг 2. Деплой в один клик

1. Открой `https://dashboard.render.com/blueprint?repo=https://github.com/ТВОЙ-НИК/santa-verse`
   (или в дашборде: New → Blueprint → вставь ссылку на репозиторий).
2. Render сам создаст оба сервиса по `render.yaml`. Нажми Apply.
3. Получишь два адреса вида `https://santa-verse.onrender.com`
   (хаб со всеми вариантами) и `https://tayny-satana-coven.onrender.com`
   (сетевой ковен с кодом).

## Шаг 3. Разбуди сервер перед игрой

Открой ссылку ковена за 5 минут до начала — первый визит будит
уснувший инстанс. Дальше, пока люди кликают, он не уснёт.

## Обновление

Правишь файлы локально → `git add . && git commit -m "..." && git push` —
Render сам подхватит и передеплоит (autodeploy включён по умолчанию).
