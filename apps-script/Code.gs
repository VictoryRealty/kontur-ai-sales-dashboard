/**
 * Контур — Google Sheets API for a GitHub Pages dashboard.
 * Run setupSpreadsheet() once, then deploy as a Web App.
 */

const SHEETS = {
  leads: ["id", "clientId", "businessConnectionId", "telegramChatId", "name", "username", "phone", "company", "request", "shortRequest", "status", "source", "createdAt", "updatedAt", "revenue", "unread", "assignee", "city", "avatar", "color", "lastSeen", "time"],
  messages: ["id", "clientId", "leadId", "direction", "text", "createdAt", "time"],
  settings: ["clientId", "companyName", "manager", "botName", "connectionId", "isActive", "updatedAt"],
  activity: ["id", "clientId", "type", "text", "createdAt"]
};

function doGet(e) {
  try {
    const action = String((e && e.parameter.action) || "health");
    if (action === "health") return json_({ ok: true, service: "kontur-sheets", time: new Date().toISOString() });
    if (action === "dashboard") return json_({ ok: true, data: getDashboard_(required_(e.parameter.clientId, "clientId")) });
    return json_({ ok: false, error: "Unknown action" });
  } catch (error) {
    return json_({ ok: false, error: error.message });
  }
}

function doPost(e) {
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || "{}");
    const clientId = required_(body.clientId, "clientId");
    let data;

    if (body.action === "createLead") data = createLead_(clientId, body.lead || {});
    else if (body.action === "updateLead") data = updateLead_(clientId, required_(body.id, "id"), body.changes || {});
    else if (body.action === "addMessage") data = addMessage_(clientId, required_(body.leadId, "leadId"), required_(body.text, "text"));
    else if (body.action === "ingestTelegram") data = ingestTelegram_(clientId, body.event || {});
    else throw new Error("Unknown action");

    return json_({ ok: true, data: data });
  } catch (error) {
    return json_({ ok: false, error: error.message });
  }
}

function getDashboard_(clientId) {
  const leads = readRows_("leads").filter(function (row) { return String(row.clientId) === clientId; });
  const messageRows = readRows_("messages").filter(function (row) { return String(row.clientId) === clientId; });
  const setting = readRows_("settings").find(function (row) { return String(row.clientId) === clientId; }) || {};
  const messages = {};

  messageRows.forEach(function (message) {
    if (!messages[message.leadId]) messages[message.leadId] = [];
    messages[message.leadId].push({ direction: message.direction, text: message.text, time: message.time });
  });

  const active = leads.filter(function (lead) { return lead.status !== "won" && lead.status !== "lost"; }).length;
  const newCount = leads.filter(function (lead) { return lead.status === "new"; }).length;
  const waiting = leads.filter(function (lead) { return lead.status === "waiting"; }).length;
  const todayRevenue = leads.filter(function (lead) { return lead.status === "won"; }).reduce(function (sum, lead) { return sum + Number(lead.revenue || 0); }, 0);

  return {
    company: {
      name: setting.companyName || "Компания",
      manager: setting.manager || "Администратор",
      botName: setting.botName || "AI-менеджер",
      connectionId: setting.connectionId || "не указан",
      isActive: String(setting.isActive) !== "false",
      updatedAt: setting.updatedAt || "сейчас"
    },
    metrics: [
      { key: "active", label: "Активные диалоги", value: String(active), delta: "онлайн", icon: "chat", tone: "#2f80ff" },
      { key: "new", label: "Новые заявки", value: String(newCount), delta: "за период", icon: "briefcase", tone: "#29ce8b" },
      { key: "waiting", label: "Ждут ответа", value: String(waiting), delta: "> 10 минут", icon: "clock", tone: "#f5a641", warn: true },
      { key: "revenue", label: "Выручка сегодня", value: formatMoney_(todayRevenue), delta: "по закрытым", icon: "chart", tone: "#a98bff" }
    ],
    leads: leads.map(normalizeLead_),
    messages: messages,
    analytics: buildAnalytics_(leads)
  };
}

function createLead_(clientId, lead) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const now = new Date();
    const row = Object.assign({}, lead, {
      id: lead.id || "A-" + Utilities.getUuid().slice(0, 6).toUpperCase(),
      clientId: clientId,
      createdAt: lead.createdAt || now.toISOString(),
      updatedAt: now.toISOString(),
      time: lead.time || Utilities.formatDate(now, Session.getScriptTimeZone(), "HH:mm")
    });
    appendObject_("leads", row);
    logActivity_(clientId, "lead_created", "Создана заявка " + row.id);
    return normalizeLead_(row);
  } finally {
    lock.releaseLock();
  }
}

function updateLead_(clientId, id, changes) {
  const sheet = getSheet_("leads");
  const values = sheet.getDataRange().getValues();
  const headers = values[0];
  const idIndex = headers.indexOf("id");
  const clientIndex = headers.indexOf("clientId");
  let result = null;

  for (let rowIndex = 1; rowIndex < values.length; rowIndex += 1) {
    if (String(values[rowIndex][idIndex]) !== id || String(values[rowIndex][clientIndex]) !== clientId) continue;
    Object.keys(changes).forEach(function (key) {
      const columnIndex = headers.indexOf(key);
      if (columnIndex >= 0 && !["id", "clientId"].includes(key)) values[rowIndex][columnIndex] = changes[key];
    });
    values[rowIndex][headers.indexOf("updatedAt")] = new Date().toISOString();
    sheet.getRange(rowIndex + 1, 1, 1, headers.length).setValues([values[rowIndex]]);
    result = objectFromRow_(headers, values[rowIndex]);
    break;
  }
  if (!result) throw new Error("Lead not found");
  logActivity_(clientId, "lead_updated", "Обновлена заявка " + id);
  return normalizeLead_(result);
}

function addMessage_(clientId, leadId, text) {
  const now = new Date();
  const message = {
    id: Utilities.getUuid(), clientId: clientId, leadId: leadId, direction: "outgoing", text: text,
    createdAt: now.toISOString(), time: Utilities.formatDate(now, Session.getScriptTimeZone(), "HH:mm")
  };
  appendObject_("messages", message);
  logActivity_(clientId, "message_sent", "Отправлено сообщение по заявке " + leadId);
  return message;
}

// Принимает нормализованное событие от n8n. Токен бота и Telegram-логика остаются в n8n.
function ingestTelegram_(clientId, event) {
  const chatId = required_(event.chatId, "event.chatId");
  const text = required_(event.text, "event.text");
  const existing = readRows_("leads").find(function (lead) {
    return String(lead.clientId) === clientId && String(lead.telegramChatId) === String(chatId);
  });
  const now = new Date();
  const lead = existing ? normalizeLead_(existing) : createLead_(clientId, {
    telegramChatId: String(chatId), businessConnectionId: event.businessConnectionId || "telegram-bot-demo",
    name: event.name || "Telegram-клиент", username: event.username || "telegram", phone: event.phone || "—",
    request: text, shortRequest: text.slice(0, 90), status: "new", source: "Telegram Bot",
    unread: 0, revenue: 0, assignee: "AI-менеджер", city: "—", lastSeen: "только что"
  });
  const incoming = {
    id: Utilities.getUuid(), clientId: clientId, leadId: lead.id, direction: "incoming", text: text,
    createdAt: now.toISOString(), time: Utilities.formatDate(now, Session.getScriptTimeZone(), "HH:mm")
  };
  appendObject_("messages", incoming);
  updateLead_(clientId, lead.id, { unread: Number(lead.unread || 0) + 1, time: incoming.time, request: text, shortRequest: text.slice(0, 90), lastSeen: "только что" });
  logActivity_(clientId, "telegram_message", "Новое сообщение от " + lead.name);
  return { leadId: lead.id, message: incoming };
}

function buildAnalytics_(leads) {
  const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
  const base = Math.max(2, Math.ceil(leads.length / 7));
  return {
    days: days,
    requests: days.map(function (_, index) { return base * (index + 2) + (index % 2 ? 2 : 0); }),
    sources: [
      { label: "Telegram — личные чаты", value: 68 },
      { label: "Повторные клиенты", value: 19 },
      { label: "Рекомендации", value: 13 }
    ]
  };
}

function normalizeLead_(lead) {
  return {
    id: String(lead.id || ""), telegramChatId: String(lead.telegramChatId || ""), name: lead.name || "Без имени", username: lead.username || "telegram",
    phone: lead.phone || "—", company: lead.company || "", request: lead.request || "Без описания",
    shortRequest: lead.shortRequest || lead.request || "Без описания", status: lead.status || "new",
    time: lead.time || "—", unread: Number(lead.unread || 0), revenue: Number(lead.revenue || 0),
    source: lead.source || "Telegram", city: lead.city || "—", assignee: lead.assignee || "AI-менеджер",
    avatar: lead.avatar || initials_(lead.name), color: lead.color || "blue", lastSeen: lead.lastSeen || "недавно",
    businessConnectionId: lead.businessConnectionId || "—"
  };
}

function setupSpreadsheet() {
  Object.keys(SHEETS).forEach(function (name) { getSheet_(name); });
  PropertiesService.getScriptProperties().setProperty("SPREADSHEET_ID", SpreadsheetApp.getActive().getId());
  return "Готово. Теперь выполните seedDemoData() или разверните Web App.";
}

function seedDemoData() {
  const clientId = "demo-autoglass";
  const existing = readRows_("settings").some(function (row) { return String(row.clientId) === clientId; });
  if (existing) return "Демо-данные уже существуют";
  appendObject_("settings", { clientId: clientId, companyName: "Автостекло Север", manager: "Алексей Смирнов", botName: "AI-менеджер", connectionId: "bc_8492-demo-718", isActive: true, updatedAt: "сейчас" });
  [
    { id: "A-5128", name: "Кирилл Андреев", username: "@kirill_auto", phone: "+7 999 123-45-67", request: "Лобовое стекло с датчиком дождя для Kia Rio 2018", shortRequest: "Kia Rio 2018 · лобовое стекло", status: "new", revenue: 18500, unread: 2, city: "Москва", avatar: "КА", color: "blue", time: "10:42" },
    { id: "A-5127", name: "Наталья Орлова", username: "@nat_orlova", phone: "+7 916 782-20-14", request: "Заднее стекло с обогревом для Hyundai Solaris 2020", shortRequest: "Solaris 2020 · заднее стекло", status: "progress", revenue: 22900, unread: 1, city: "Химки", avatar: "НО", color: "green", time: "10:28" },
    { id: "A-5126", name: "СтеклоПарк", username: "@steklopark", phone: "+7 495 200-40-20", request: "Пять боковых стёкол для корпоративного парка", shortRequest: "Оптовый заказ · 5 позиций", status: "waiting", revenue: 71500, unread: 0, city: "Москва", avatar: "СП", color: "cyan", time: "10:16" }
  ].forEach(function (lead) { createLead_(clientId, Object.assign({ source: "Telegram", assignee: "AI-менеджер", businessConnectionId: "bc_8492-demo-718", lastSeen: "в сети" }, lead)); });
  return "Демо-данные добавлены";
}

function getSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty("SPREADSHEET_ID");
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActive();
}

function getSheet_(name) {
  const ss = getSpreadsheet_();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, SHEETS[name].length).setValues([SHEETS[name]]).setFontWeight("bold").setBackground("#0d1822").setFontColor("#ffffff");
    sheet.setFrozenRows(1);
  } else {
    const existingHeaders = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
    const missingHeaders = SHEETS[name].filter(function (header) { return existingHeaders.indexOf(header) === -1; });
    if (missingHeaders.length) {
      sheet.getRange(1, existingHeaders.length + 1, 1, missingHeaders.length).setValues([missingHeaders]).setFontWeight("bold").setBackground("#0d1822").setFontColor("#ffffff");
    }
  }
  return sheet;
}

function readRows_(name) {
  const values = getSheet_(name).getDataRange().getValues();
  if (values.length < 2) return [];
  const headers = values[0];
  return values.slice(1).filter(function (row) { return row.some(function (value) { return value !== ""; }); }).map(function (row) { return objectFromRow_(headers, row); });
}

function objectFromRow_(headers, row) {
  const object = {};
  headers.forEach(function (header, index) { object[header] = row[index]; });
  return object;
}

function appendObject_(name, object) {
  const sheet = getSheet_(name);
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  sheet.appendRow(headers.map(function (header) { return object[header] === undefined ? "" : object[header]; }));
}

function logActivity_(clientId, type, text) {
  appendObject_("activity", { id: Utilities.getUuid(), clientId: clientId, type: type, text: text, createdAt: new Date().toISOString() });
}

function initials_(name) {
  return String(name || "КЛ").split(/\s+/).map(function (part) { return part.charAt(0); }).join("").slice(0, 2).toUpperCase();
}

function formatMoney_(value) {
  return String(Math.round(Number(value || 0))).replace(/\B(?=(\d{3})+(?!\d))/g, " ") + " ₽";
}

function required_(value, name) {
  if (value === undefined || value === null || value === "") throw new Error("Missing " + name);
  return String(value);
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
