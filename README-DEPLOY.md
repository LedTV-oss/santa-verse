# Деплой Санта-Вселенной на Render (бесплатно)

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
