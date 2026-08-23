# Контур — панель AI-продаж в Telegram

Адаптивная статическая панель для контроля личных Telegram-диалогов через Business Connection ID. Интерфейс работает на GitHub Pages, а данные читает и записывает через Google Apps Script в Google Sheets.

## Что уже работает

- сводка по активным диалогам, заявкам, ожиданию и выручке;
- воронка продаж, список обращений и карточки клиентов;
- рабочий экран диалогов с мобильным режимом;
- поиск и фильтрация заявок;
- создание заявки и отправка сообщения через API-адаптер;
- аналитика и экран настроек;
- loading, empty, error и success-состояния;
- полностью автономный демо-режим без внешних библиотек.

## Локальный запуск

Откройте терминал в корне проекта:

```powershell
python -m http.server 4173
```

Затем перейдите на `http://localhost:4173`.

## Подключение Google Sheets

1. Создайте пустую Google-таблицу.
2. Откройте **Расширения → Apps Script**.
3. Скопируйте содержимое `apps-script/Code.gs` и `apps-script/appsscript.json` в проект Apps Script.
4. Запустите функцию `setupSpreadsheet()` и выдайте разрешения.
5. Для тестовых данных один раз запустите `seedDemoData()`.
6. Нажмите **Deploy → New deployment → Web app**.
7. Выполнение: от вашего аккаунта. Доступ: `Anyone` (либо настройте собственную авторизацию).
8. Скопируйте URL развёртывания и укажите его в `config.js`:

```js
window.PANEL_CONFIG = {
  apiUrl: "https://script.google.com/macros/s/DEPLOYMENT_ID/exec",
  clientId: "demo-autoglass",
  n8nWebhookUrl: "https://YOUR-N8N-DOMAIN/webhook/kontur-send-message",
  demoMode: false
};
```

Листы `leads`, `messages`, `settings` и `activity` создаются автоматически. Поле `clientId` разделяет данные разных заказчиков, а `businessConnectionId` связывает заявку с Telegram Business.

## Связка с Telegram-ботом через n8n

После `Telegram Trigger` добавьте `Edit Fields` и `HTTP Request` к Apps Script. Тело запроса:

```json
{
  "action": "ingestTelegram",
  "clientId": "demo-autoglass",
  "event": { "chatId": "={{ $json.message.chat.id }}", "name": "={{ $json.message.chat.first_name || $json.message.chat.username }}", "username": "={{ $json.message.chat.username || 'telegram' }}", "text": "={{ $json.message.text }}" }
}
```

Создайте второй workflow: `Webhook` (POST, путь `kontur-send-message`) → `Telegram: Send Message`. В Chat ID поставьте `={{ $json.body.chatId }}`, в Text — `={{ $json.body.text }}`. Production URL webhook укажите в `n8nWebhookUrl` в `config.js`.

Токен бота остаётся только в учётных данных n8n; в GitHub Pages он не попадает.

## GitHub Pages

1. Создайте GitHub-репозиторий и отправьте проект в ветку `main`.
2. В репозитории откройте **Settings → Pages → Source** и выберите **GitHub Actions**.
3. Workflow `.github/workflows/pages.yml` автоматически опубликует панель.

Все пути относительные, поэтому панель работает как в корневом домене, так и в `username.github.io/repository/`.

## Важное про безопасность

GitHub Pages — публичный статический хостинг. Не размещайте в `config.js` токен Telegram-бота, ключ Google API или другие секреты. Текущий Apps Script подходит для демо и некритичных CRM-данных, но `clientId` сам по себе не является авторизацией.

Для боевого кабинета добавьте проверку пользователя на серверной стороне. Если панель открывается как Telegram Mini App, оптимальный вариант — передавать `Telegram.WebApp.initData` в Apps Script и проверять подпись с помощью bot token, хранящегося только в Script Properties.

## Структура

- `index.html` — оболочка приложения и SVG-иконки;
- `styles.css` — дизайн-система и адаптивность;
- `src/app.js` — экраны и интерактивность;
- `src/api.js` — адаптер Google Apps Script с демо-fallback;
- `src/mock-data.js` — демонстрационный набор данных;
- `apps-script/Code.gs` — backend для Google Sheets;
- `STYLESEED.md` и `.styleseed/rulesets/night-operator/` — локальная дизайн-грамматика.
