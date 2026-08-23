import { DashboardAPI } from "./api.js";

const root = document.querySelector("#viewRoot");
const modalRoot = document.querySelector("#modalRoot");
const toastRoot = document.querySelector("#toastRoot");
const pageTitle = document.querySelector("#pageTitle");
const eyebrow = document.querySelector("#eyebrow");

const state = {
  data: null,
  view: location.hash.slice(1) || "overview",
  leadFilter: "all",
  leadSearch: "",
  selectedLeadId: null,
  connectionActive: true
};

const views = {
  overview: ["Добрый день, Алексей", "Панель управления"],
  deals: ["Заявки", "Продажи и обращения"],
  dialogs: ["Диалоги", "Telegram Business"],
  clients: ["Клиенты", "Единая база"],
  analytics: ["Аналитика", "Последние 7 дней"],
  settings: ["Настройки", "Интеграции и профиль"]
};

const statusMap = {
  new: ["Новая", "status-new"],
  progress: ["В работе", "status-progress"],
  waiting: ["Ждёт ответа", "status-waiting"],
  won: ["Продажа", "status-won"],
  lost: ["Закрыта", "status-lost"]
};

function icon(name) {
  return `<svg aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>'"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "'": "&#39;", '"': "&quot;" }[char]));
}

function money(value) {
  return new Intl.NumberFormat("ru-RU").format(value || 0) + " ₽";
}

function statusBadge(status) {
  const [label, className] = statusMap[status] || statusMap.new;
  return `<span class="status ${className}">${label}</span>`;
}

function leadRow(lead, selectable = false) {
  return `
    <button class="lead-row ${selectable && state.selectedLeadId === lead.id ? "selected" : ""}" data-lead-id="${lead.id}">
      <span class="lead-avatar-wrap"><span class="avatar avatar-${lead.color}">${escapeHtml(lead.avatar)}</span>${lead.lastSeen === "в сети" ? '<i class="presence"></i>' : ""}</span>
      <span class="lead-main">
        <span class="lead-title-line"><strong>${escapeHtml(lead.name)}</strong><small class="lead-id">${lead.id}</small></span>
        <p>${escapeHtml(lead.shortRequest)}</p>
      </span>
      <span class="lead-meta"><span class="lead-time">${escapeHtml(lead.time)}</span>${lead.unread ? `<span class="unread">${lead.unread}</span>` : statusBadge(lead.status)}</span>
    </button>`;
}

function renderLoading() {
  root.innerHTML = `
    <section class="view loading-state">
      <div class="state-inner" aria-label="Загрузка данных">
        <div class="skeleton" style="width:52px;height:52px;margin-bottom:16px"></div>
        <div class="skeleton" style="width:180px;height:16px;margin-bottom:10px"></div>
        <div class="skeleton" style="width:240px;height:10px"></div>
      </div>
    </section>`;
}

function renderOverview() {
  const d = state.data;
  const activeLeads = d.leads.filter((lead) => !["won", "lost"].includes(lead.status)).slice(0, 5);
  return `
    <section class="view">
      ${d.connectionError ? `<div class="connection-warning">Google Sheets временно недоступен — показаны демо-данные.</div>` : ""}
      <div class="connection-strip">
        <div class="connection-main">
          <span class="bot-orbit">${icon("bot")}</span>
          <div>
            <h2><span class="online-dot"></span><span id="connectionTitle">AI-менеджер ${state.connectionActive ? "работает" : "приостановлен"}</span></h2>
            <p>${state.connectionActive ? "Отвечает клиентам и фиксирует заявки в Google Sheets" : "Новые сообщения остаются без автоматического ответа"}</p>
          </div>
        </div>
        <div class="connection-side">
          <div class="connection-stat"><span>Business Connection ID</span><strong>${escapeHtml(d.company.connectionId)}</strong></div>
          <button class="toggle ${state.connectionActive ? "" : "off"}" data-action="toggle-bot" aria-label="${state.connectionActive ? "Остановить" : "Запустить"} AI-менеджера" aria-pressed="${state.connectionActive}"></button>
        </div>
      </div>

      <div class="metrics-grid">
        ${d.metrics.map((item) => `
          <article class="metric-card" style="--tone:${item.tone}">
            <div class="metric-top"><span>${item.label}</span><span class="metric-icon">${icon(item.icon)}</span></div>
            <div class="metric-bottom"><strong class="metric-value">${item.value}</strong><span class="metric-delta ${item.warn ? "warn" : ""}">${item.delta}</span></div>
          </article>`).join("")}
      </div>

      <div class="dashboard-grid">
        <div class="column-stack">
          <section class="panel">
            <header class="panel-header"><div><h3>Активные диалоги</h3><p>Сначала — клиенты, которые ждут вашего внимания</p></div><span class="live-label"><span class="online-dot"></span>в реальном времени</span><button class="ghost-button" data-view="dialogs">Все ${icon("arrow")}</button></header>
            <div class="list">${activeLeads.map((lead) => leadRow(lead)).join("")}</div>
          </section>
          <section class="panel">
            <header class="panel-header"><div><h3>Последние заявки</h3><p>Обновлено ${d.company.updatedAt}</p></div><button class="ghost-button" data-view="deals">Открыть воронку ${icon("arrow")}</button></header>
            <div class="table-scroll"><table class="data-table"><thead><tr><th>Клиент</th><th>Статус</th><th>Источник</th><th>Сумма</th><th>Время</th></tr></thead><tbody>
              ${d.leads.slice(0,5).map((lead) => `<tr data-lead-id="${lead.id}"><td><div class="table-client"><span class="avatar avatar-${lead.color}">${lead.avatar}</span><span><strong>${escapeHtml(lead.name)}</strong><small>${escapeHtml(lead.shortRequest)}</small></span></div></td><td>${statusBadge(lead.status)}</td><td class="muted">${lead.source}</td><td class="money">${money(lead.revenue)}</td><td class="muted">${lead.time}</td></tr>`).join("")}
            </tbody></table></div>
          </section>
        </div>
        <div class="column-stack">
          <section class="panel">
            <header class="panel-header"><div><h3>Воронка сегодня</h3><p>12 новых обращений</p></div><button class="icon-button" data-view="analytics" aria-label="Открыть аналитику">${icon("chart")}</button></header>
            <div class="funnel">
              <div class="funnel-row"><span>Новые</span><div class="bar"><i style="width:100%"></i></div><b>12</b></div>
              <div class="funnel-row"><span>Квалифицированы</span><div class="bar"><i style="width:75%"></i></div><b>9</b></div>
              <div class="funnel-row"><span>Получили цену</span><div class="bar orange"><i style="width:50%"></i></div><b>6</b></div>
              <div class="funnel-row"><span>Продажи</span><div class="bar green"><i style="width:25%"></i></div><b>3</b></div>
            </div>
          </section>
          <section class="panel">
            <header class="panel-header"><div><h3>Требуют внимания</h3><p>Срок ответа превысил 10 минут</p></div><span class="unread">3</span></header>
            <div class="attention-list">
              ${d.leads.filter((x) => ["waiting","new"].includes(x.status)).slice(0,3).map((lead, i) => `<button class="attention-item ghost-row" data-lead-id="${lead.id}" style="border:0;width:100%;text-align:left;background:transparent;color:inherit;cursor:pointer"><span class="attention-icon">${icon("clock")}</span><span><strong>${escapeHtml(lead.name)}</strong><p>${escapeHtml(lead.shortRequest)}</p></span><time>${12 + i * 4} мин</time></button>`).join("")}
            </div>
          </section>
        </div>
      </div>
    </section>`;
}

function filteredLeads() {
  return state.data.leads.filter((lead) => {
    const inFilter = state.leadFilter === "all" || lead.status === state.leadFilter;
    const haystack = `${lead.name} ${lead.username} ${lead.phone} ${lead.request} ${lead.id}`.toLowerCase();
    return inFilter && haystack.includes(state.leadSearch.toLowerCase());
  });
}

function renderDeals() {
  const leads = filteredLeads();
  const count = (key) => state.data.leads.filter((lead) => key === "all" || lead.status === key).length;
  return `
    <section class="view">
      <div class="view-header"><div><h2>Входящие заявки</h2><p>Все обращения из личных Telegram-чатов</p></div><button class="primary-button" data-action="new-lead">${icon("plus")}Новая заявка</button></div>
      <div class="filters">
        ${[["all","Все"],["new","Новые"],["progress","В работе"],["waiting","Ждут ответа"],["won","Продажи"],["lost","Закрытые"]].map(([key,label]) => `<button class="filter-chip ${state.leadFilter === key ? "active" : ""}" data-filter="${key}">${label}<b>${count(key)}</b></button>`).join("")}
      </div>
      <section class="panel">
        <header class="panel-header"><div class="search-field" style="width:min(360px,100%)">${icon("search")}<input id="leadSearch" value="${escapeHtml(state.leadSearch)}" placeholder="Имя, телефон, автомобиль или ID" aria-label="Поиск заявок"></div><span class="muted" style="font-size:10px">Найдено: ${leads.length}</span></header>
        ${leads.length ? `<div class="table-scroll"><table class="data-table"><thead><tr><th>Клиент</th><th>Заявка</th><th>Статус</th><th>Ответственный</th><th>Потенциал</th><th>Время</th></tr></thead><tbody>
          ${leads.map((lead) => `<tr data-lead-id="${lead.id}"><td><div class="table-client"><span class="avatar avatar-${lead.color}">${lead.avatar}</span><span><strong>${escapeHtml(lead.name)}</strong><small>${escapeHtml(lead.username)}</small></span></div></td><td>${escapeHtml(lead.shortRequest)}</td><td>${statusBadge(lead.status)}</td><td class="muted">${lead.assignee}</td><td class="money">${money(lead.revenue)}</td><td class="muted">${lead.time}</td></tr>`).join("")}
        </tbody></table></div>` : renderEmptyInline("Ничего не найдено", "Измените фильтр или поисковый запрос.", "search")}
      </section>
    </section>`;
}

function messagesFor(lead) {
  return state.data.messages[lead.id] || [
    { direction: "incoming", text: lead.request, time: lead.time },
    { direction: "outgoing", text: "Здравствуйте! Уже уточняю наличие и стоимость. Вернусь с вариантами в течение нескольких минут.", time: lead.time }
  ];
}

function renderDialogs() {
  const selected = state.data.leads.find((lead) => lead.id === state.selectedLeadId) || state.data.leads[0];
  state.selectedLeadId = selected.id;
  const messages = messagesFor(selected);
  return `
    <section class="view">
      <div class="dialog-layout ${state.dialogMobileOpen ? "chat-open" : ""}">
        <aside class="dialog-list-panel">
          <header class="dialog-panel-header"><h3>Диалоги <span class="muted">${state.data.leads.length}</span></h3><div class="search-field">${icon("search")}<input id="dialogSearch" placeholder="Поиск диалога" aria-label="Поиск диалога"></div></header>
          <div class="dialog-leads">${state.data.leads.map((lead) => leadRow(lead, true)).join("")}</div>
        </aside>
        <article class="chat">
          <header class="chat-head">
            <button class="icon-button mobile-back" data-action="dialog-back" aria-label="Назад к диалогам" style="display:none">${icon("arrow")}</button>
            <span class="avatar avatar-${selected.color}">${selected.avatar}</span>
            <span><strong>${escapeHtml(selected.name)}</strong><small><span class="online-dot"></span>${escapeHtml(selected.lastSeen)}</small></span>
            <button class="icon-button" aria-label="Позвонить">${icon("phone")}</button><button class="icon-button" aria-label="Действия">${icon("more")}</button>
          </header>
          <div class="messages" id="messages">
            ${messages.map((message) => `<div class="message ${message.direction}"><div class="bubble">${escapeHtml(message.text)}</div><div class="message-meta"><span>${message.time}</span>${message.direction === "outgoing" ? icon("check") : ""}</div></div>`).join("")}
            ${selected.status !== "won" ? `<div class="typing"><span class="typing-dots"><i></i><i></i><i></i></span>AI анализирует контекст диалога</div>` : ""}
          </div>
          <form class="composer" id="messageForm"><div class="composer-box"><textarea name="message" rows="1" placeholder="Написать клиенту…" aria-label="Сообщение клиенту"></textarea><button type="submit" aria-label="Отправить">${icon("send")}</button></div></form>
        </article>
        <aside class="dialog-info"><div class="dialog-info-inner">
          <div class="info-profile"><span class="avatar avatar-${selected.color}">${selected.avatar}</span><h3>${escapeHtml(selected.name)}</h3><p>${escapeHtml(selected.username)}</p>${statusBadge(selected.status)}</div>
          <div class="info-grid">
            <div class="info-item"><span>Заявка</span><strong>${selected.id} · ${escapeHtml(selected.shortRequest)}</strong></div>
            <div class="info-item"><span>Телефон</span><strong>${escapeHtml(selected.phone)}</strong></div>
            <div class="info-item"><span>Город</span><strong>${escapeHtml(selected.city)}</strong></div>
            <div class="info-item"><span>Потенциал сделки</span><strong>${money(selected.revenue)}</strong></div>
            <div class="info-item"><span>Business Connection ID</span><strong>${escapeHtml(selected.businessConnectionId)}</strong></div>
          </div>
          <div class="info-actions"><button class="primary-button" data-action="take-dialog">Передать диалог себе</button><button class="secondary-button" data-action="edit-lead">${icon("edit")}Изменить заявку</button></div>
        </div></aside>
      </div>
    </section>`;
}

function renderClients() {
  const clients = state.data.leads.filter((lead, index, arr) => arr.findIndex((x) => x.phone === lead.phone) === index);
  return `
    <section class="view">
      <div class="view-header"><div><h2>База клиентов</h2><p>${clients.length} контактов · автоматически из диалогов</p></div><div class="header-tools"><label class="search-field">${icon("search")}<input id="clientSearch" placeholder="Найти клиента" aria-label="Поиск клиентов"></label></div></div>
      <div class="clients-grid" id="clientsGrid">
        ${clients.map((client) => `<article class="client-card" data-lead-id="${client.id}" data-search="${escapeHtml(`${client.name} ${client.phone} ${client.username}`.toLowerCase())}"><div class="client-card-head"><span class="avatar avatar-${client.color}">${client.avatar}</span><span><strong>${escapeHtml(client.name)}</strong><small>${escapeHtml(client.phone)}</small></span>${statusBadge(client.status)}</div><div class="client-stats"><div class="client-stat"><span>Последняя заявка</span><strong>${client.id}</strong></div><div class="client-stat"><span>Сумма</span><strong>${money(client.revenue)}</strong></div></div></article>`).join("")}
      </div>
    </section>`;
}

function chartSvg(values, labels) {
  const w = 680, h = 240, px = 34, py = 20;
  const min = 0, max = Math.max(...values) * 1.15;
  const points = values.map((value, i) => {
    const x = px + i * ((w - px * 2) / (values.length - 1));
    const y = h - py - ((value - min) / (max - min)) * (h - py * 2);
    return { x, y, value, label: labels[i] };
  });
  const line = points.map((p, i) => `${i ? "L" : "M"}${p.x},${p.y}`).join(" ");
  const area = `${line} L${points.at(-1).x},${h-py} L${points[0].x},${h-py} Z`;
  return `<svg class="chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Динамика обращений за 7 дней"><defs><linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f80ff" stop-opacity=".25"/><stop offset="1" stop-color="#2f80ff" stop-opacity="0"/></linearGradient></defs>${[.25,.5,.75,1].map((v) => `<line class="grid-line" x1="${px}" x2="${w-px}" y1="${h-py-v*(h-py*2)}" y2="${h-py-v*(h-py*2)}"/>`).join("")}<path class="area" d="${area}"/><path class="line" d="${line}"/>${points.map((p) => `<circle class="point" cx="${p.x}" cy="${p.y}" r="4"><title>${p.label}: ${p.value}</title></circle><text class="axis-label" x="${p.x}" y="${h-2}" text-anchor="middle">${p.label}</text>`).join("")}</svg>`;
}

function renderAnalytics() {
  const a = state.data.analytics;
  return `
    <section class="view">
      <div class="view-header"><div><h2>Результаты AI-менеджера</h2><p>Период: последние 7 дней</p></div><button class="secondary-button">${icon("refresh")}Обновить</button></div>
      <div class="metrics-grid">
        <article class="metric-card"><div class="metric-top"><span>Всего обращений</span><span class="metric-icon">${icon("chat")}</span></div><div class="metric-bottom"><strong class="metric-value">393</strong><span class="metric-delta">+21%</span></div></article>
        <article class="metric-card" style="--tone:#29ce8b"><div class="metric-top"><span>Квалифицировано</span><span class="metric-icon">${icon("check")}</span></div><div class="metric-bottom"><strong class="metric-value">148</strong><span class="metric-delta">37,7%</span></div></article>
        <article class="metric-card" style="--tone:#f5a641"><div class="metric-top"><span>Средний ответ</span><span class="metric-icon">${icon("clock")}</span></div><div class="metric-bottom"><strong class="metric-value">24 сек</strong><span class="metric-delta">−8 сек</span></div></article>
        <article class="metric-card" style="--tone:#a98bff"><div class="metric-top"><span>Конверсия в продажу</span><span class="metric-icon">${icon("chart")}</span></div><div class="metric-bottom"><strong class="metric-value">28,4%</strong><span class="metric-delta">+3,2%</span></div></article>
      </div>
      <div class="analytics-grid">
        <section class="panel chart-panel"><header class="panel-header"><div><h3>Динамика обращений</h3><p>Рост к прошлой неделе: 21%</p></div></header><div class="chart-wrap">${chartSvg(a.requests,a.days)}</div></section>
        <section class="panel"><header class="panel-header"><div><h3>Источники заявок</h3><p>Доля всех обращений</p></div></header><div class="source-list">${a.sources.map((source, i) => `<div class="source-row"><span>${source.label}</span><b>${source.value}%</b><div class="bar ${i===1 ? "green" : i===2 ? "orange" : ""}"><i style="width:${source.value}%"></i></div></div>`).join("")}</div></section>
      </div>
    </section>`;
}

function renderSettings() {
  const c = state.data.company;
  return `
    <section class="view">
      <div class="view-header"><div><h2>Настройки панели</h2><p>Профиль компании и подключения</p></div><button class="primary-button" form="settingsForm" type="submit">${icon("check")}Сохранить</button></div>
      <div class="settings-layout">
        <form class="panel" id="settingsForm">
          <div class="settings-section"><h3>Компания</h3><p>Эти данные видит команда в панели.</p><div class="form-grid"><div class="field"><label for="companyName">Название</label><input id="companyName" value="${escapeHtml(c.name)}"></div><div class="field"><label for="managerName">Ответственный</label><input id="managerName" value="${escapeHtml(c.manager)}"></div><div class="field full"><label for="botPrompt">Роль AI-менеджера</label><textarea id="botPrompt">Консультируй клиентов по наличию и стоимости автостёкол. Сначала уточняй марку, модель, год и комплектацию автомобиля.</textarea></div></div></div>
          <div class="settings-section"><h3>Автоматизация</h3><p>Параметры передачи диалога человеку.</p><div class="form-grid"><div class="field"><label for="timeout">Передать после ожидания</label><select id="timeout"><option>10 минут</option><option>15 минут</option><option>30 минут</option></select></div><div class="field"><label for="timezone">Часовой пояс</label><select id="timezone"><option>Europe/Moscow (UTC+3)</option></select></div></div></div>
        </form>
        <section class="panel"><header class="panel-header"><div><h3>Интеграции</h3><p>Состояние подключений</p></div></header><div class="settings-section">
          <div class="integration-card"><span class="integration-icon">${icon("send")}</span><span><strong>Telegram Business</strong><small>${escapeHtml(c.connectionId)}</small></span><span class="status status-progress">Подключено</span></div>
          <div class="integration-card"><span class="integration-icon">${icon("grid")}</span><span><strong>Google Sheets</strong><small>${window.PANEL_CONFIG?.apiUrl ? "Рабочая таблица" : "Демо-режим"}</small></span><span class="status ${window.PANEL_CONFIG?.apiUrl ? "status-progress" : "status-waiting"}">${window.PANEL_CONFIG?.apiUrl ? "Подключено" : "Настроить"}</span></div>
          <div class="integration-card"><span class="integration-icon">${icon("link")}</span><span><strong>GitHub Pages</strong><small>Статический хостинг</small></span><span class="status status-progress">Готово</span></div>
        </div></section>
      </div>
    </section>`;
}

function renderEmptyInline(title, text, iconName) {
  return `<div class="empty-state"><div class="state-inner"><span class="state-icon">${icon(iconName)}</span><h3>${title}</h3><p>${text}</p></div></div>`;
}

function render() {
  if (!state.data) return renderLoading();
  const renderer = { overview: renderOverview, deals: renderDeals, dialogs: renderDialogs, clients: renderClients, analytics: renderAnalytics, settings: renderSettings }[state.view] || renderOverview;
  const meta = views[state.view] || views.overview;
  pageTitle.textContent = meta[0];
  eyebrow.textContent = meta[1];
  root.innerHTML = renderer();
  document.querySelectorAll("[data-view]").forEach((el) => el.classList.toggle("active", el.dataset.view === state.view));
  if (state.view === "dialogs") requestAnimationFrame(() => { const messages = document.querySelector("#messages"); if (messages) messages.scrollTop = messages.scrollHeight; });
}

function goToView(view) {
  if (!views[view]) view = "overview";
  state.view = view;
  state.dialogMobileOpen = false;
  history.replaceState(null, "", `#${view}`);
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openLead(id) {
  state.selectedLeadId = id;
  state.dialogMobileOpen = true;
  goToView("dialogs");
  state.dialogMobileOpen = true;
  render();
}

function toast(message) {
  const node = document.createElement("div");
  node.className = "toast";
  node.innerHTML = `${icon("check")}<span>${escapeHtml(message)}</span>`;
  toastRoot.append(node);
  setTimeout(() => node.remove(), 2800);
}

function openNewLeadModal() {
  modalRoot.innerHTML = `<div class="modal-backdrop" data-action="close-modal"><form class="modal" id="newLeadForm" aria-modal="true" role="dialog" aria-labelledby="newLeadTitle" onclick="event.stopPropagation()"><header class="modal-head"><h2 id="newLeadTitle">Новая заявка</h2><button type="button" class="close-button" data-action="close-modal" aria-label="Закрыть">×</button></header><div class="modal-body"><div class="form-grid"><div class="field"><label for="leadName">Имя клиента</label><input id="leadName" name="name" required placeholder="Иван Петров" autofocus></div><div class="field"><label for="leadPhone">Телефон</label><input id="leadPhone" name="phone" required placeholder="+7 999 000-00-00"></div><div class="field full"><label for="leadRequest">Запрос</label><textarea id="leadRequest" name="request" required placeholder="Что нужно клиенту?"></textarea></div><div class="field"><label for="leadStatus">Статус</label><select id="leadStatus" name="status"><option value="new">Новая</option><option value="progress">В работе</option></select></div><div class="field"><label for="leadRevenue">Потенциал, ₽</label><input id="leadRevenue" name="revenue" type="number" min="0" value="0"></div></div><div class="modal-actions"><button type="button" class="secondary-button" data-action="close-modal">Отмена</button><button type="submit" class="primary-button">${icon("plus")}Создать заявку</button></div></div></form></div>`;
  requestAnimationFrame(() => modalRoot.querySelector("input")?.focus());
}

function closeModal() { modalRoot.innerHTML = ""; }

async function submitNewLead(form) {
  const values = Object.fromEntries(new FormData(form));
  const id = `A-${5130 + state.data.leads.length}`;
  const lead = { id, name: values.name, phone: values.phone, username: "telegram", company: "", request: values.request, shortRequest: values.request, status: values.status, time: new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }), unread: 0, revenue: Number(values.revenue), source: "Вручную", city: "—", assignee: "Алексей", avatar: values.name.split(/\s+/).map((x) => x[0]).join("").slice(0,2).toUpperCase(), color: "blue", lastSeen: "только что", businessConnectionId: state.data.company.connectionId };
  form.querySelector("button[type=submit]").disabled = true;
  await DashboardAPI.createLead(lead);
  state.data.leads.unshift(lead);
  closeModal();
  document.querySelector("#navLeadCount").textContent = state.data.leads.length;
  toast("Заявка создана");
  state.view = "deals";
  render();
}

document.addEventListener("click", (event) => {
  const viewTarget = event.target.closest("[data-view]");
  if (viewTarget) return goToView(viewTarget.dataset.view);
  const leadTarget = event.target.closest("[data-lead-id]");
  if (leadTarget) return openLead(leadTarget.dataset.leadId);
  const filterTarget = event.target.closest("[data-filter]");
  if (filterTarget) { state.leadFilter = filterTarget.dataset.filter; return render(); }
  const actionTarget = event.target.closest("[data-action]");
  if (!actionTarget) return;
  const action = actionTarget.dataset.action;
  if (action === "new-lead") openNewLeadModal();
  if (action === "close-modal") closeModal();
  if (action === "toggle-bot") { state.connectionActive = !state.connectionActive; render(); toast(state.connectionActive ? "AI-менеджер запущен" : "AI-менеджер приостановлен"); }
  if (action === "dialog-back") { state.dialogMobileOpen = false; render(); }
  if (action === "take-dialog") toast("Диалог передан Алексею");
  if (action === "edit-lead") toast("Карточка заявки открыта для редактирования");
});

document.addEventListener("input", (event) => {
  if (event.target.id === "leadSearch") { state.leadSearch = event.target.value; render(); requestAnimationFrame(() => { const input = document.querySelector("#leadSearch"); input?.focus(); input?.setSelectionRange(state.leadSearch.length, state.leadSearch.length); }); }
  if (event.target.id === "clientSearch") {
    const query = event.target.value.toLowerCase();
    document.querySelectorAll(".client-card").forEach((card) => card.hidden = !card.dataset.search.includes(query));
  }
  if (event.target.id === "dialogSearch") {
    const query = event.target.value.toLowerCase();
    document.querySelectorAll(".dialog-leads .lead-row").forEach((row) => {
      const lead = state.data.leads.find((x) => x.id === row.dataset.leadId);
      row.hidden = !`${lead.name} ${lead.request} ${lead.username}`.toLowerCase().includes(query);
    });
  }
});

document.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (event.target.id === "newLeadForm") return submitNewLead(event.target);
  if (event.target.id === "messageForm") {
    const textarea = event.target.elements.message;
    const text = textarea.value.trim();
    if (!text) return;
    const lead = state.data.leads.find((item) => item.id === state.selectedLeadId);
    const result = await DashboardAPI.sendTelegramMessage(lead, text);
    state.data.messages[state.selectedLeadId] ||= [];
    state.data.messages[state.selectedLeadId].push({ direction: "outgoing", text, time: new Date().toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" }) });
    render();
    toast(result.delivered ? "Сообщение отправлено в Telegram" : "Сообщение сохранено — подключите n8n для отправки");
  }
  if (event.target.id === "settingsForm") toast("Настройки сохранены");
});

document.querySelector("#globalSearch").addEventListener("keydown", (event) => {
  if (event.key === "Enter") { state.leadSearch = event.target.value; goToView("deals"); }
});

document.addEventListener("keydown", (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); document.querySelector("#globalSearch").focus(); }
  if (event.key === "Escape") closeModal();
});

window.addEventListener("hashchange", () => goToView(location.hash.slice(1)));

renderLoading();
DashboardAPI.load().then((data) => {
  state.data = data;
  state.connectionActive = data.company.isActive;
  state.selectedLeadId = data.leads[0]?.id || null;
  document.querySelector("#navLeadCount").textContent = data.leads.length;
  render();
}).catch((error) => {
  console.error(error);
  root.innerHTML = `<section class="view error-state"><div class="state-inner"><span class="state-icon">${icon("refresh")}</span><h3>Не удалось загрузить данные</h3><p>Проверьте адрес Google Apps Script и повторите попытку.</p><button class="primary-button" onclick="location.reload()">Повторить</button></div></section>`;
});
