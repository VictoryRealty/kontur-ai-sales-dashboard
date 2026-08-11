export const mockData = {
  company: {
    name: "Автостекло Север",
    manager: "Алексей Смирнов",
    botName: "AI-менеджер",
    connectionId: "bc_8492••••718",
    isActive: true,
    updatedAt: "сейчас"
  },
  metrics: [
    { key: "active", label: "Активные диалоги", value: "18", delta: "+4 за час", icon: "chat", tone: "#2f80ff" },
    { key: "new", label: "Новые заявки", value: "12", delta: "+3 сегодня", icon: "briefcase", tone: "#29ce8b" },
    { key: "waiting", label: "Ждут ответа", value: "4", delta: "> 10 минут", icon: "clock", tone: "#f5a641", warn: true },
    { key: "revenue", label: "Выручка сегодня", value: "84 500 ₽", delta: "+18% к вчера", icon: "chart", tone: "#a98bff" }
  ],
  leads: [
    { id: "A-5128", name: "Кирилл Андреев", username: "@kirill_auto", phone: "+7 999 123-45-67", company: "", request: "Лобовое стекло с датчиком дождя для Kia Rio 2018", shortRequest: "Kia Rio 2018 · лобовое стекло", status: "new", time: "10:42", unread: 2, revenue: 18500, source: "Telegram", city: "Москва", assignee: "AI-менеджер", avatar: "КА", color: "blue", lastSeen: "в сети", businessConnectionId: "bc_8492••••718" },
    { id: "A-5127", name: "Наталья Орлова", username: "@nat_orlova", phone: "+7 916 782-20-14", company: "", request: "Заднее стекло с обогревом для Hyundai Solaris 2020", shortRequest: "Solaris 2020 · заднее стекло", status: "progress", time: "10:28", unread: 1, revenue: 22900, source: "Telegram", city: "Химки", assignee: "AI-менеджер", avatar: "НО", color: "green", lastSeen: "была 2 мин назад", businessConnectionId: "bc_8492••••718" },
    { id: "A-5126", name: "СтеклоПарк", username: "@steklopark", phone: "+7 495 200-40-20", company: "СтеклоПарк", request: "Пять боковых стёкол для корпоративного парка", shortRequest: "Оптовый заказ · 5 позиций", status: "progress", time: "10:16", unread: 0, revenue: 71500, source: "Рекомендация", city: "Москва", assignee: "Алексей", avatar: "СП", color: "cyan", lastSeen: "был 7 мин назад", businessConnectionId: "bc_8492••••718" },
    { id: "A-5125", name: "Тимур Волков", username: "@timvolk", phone: "+7 903 617-18-11", company: "", request: "Боковое стекло переднее левое для Skoda Octavia 2017", shortRequest: "Skoda Octavia · боковое стекло", status: "waiting", time: "09:54", unread: 0, revenue: 14200, source: "Telegram", city: "Мытищи", assignee: "AI-менеджер", avatar: "ТВ", color: "orange", lastSeen: "был 14 мин назад", businessConnectionId: "bc_8492••••718" },
    { id: "A-5124", name: "Виктория Лебедева", username: "@vika_lebe", phone: "+7 985 301-19-02", company: "", request: "Лобовое стекло с проекцией для Toyota Camry 2021", shortRequest: "Toyota Camry · стекло с HUD", status: "new", time: "09:41", unread: 3, revenue: 46800, source: "Telegram", city: "Москва", assignee: "AI-менеджер", avatar: "ВЛ", color: "purple", lastSeen: "в сети", businessConnectionId: "bc_8492••••718" },
    { id: "A-5123", name: "Антон Серов", username: "@antonserov", phone: "+7 977 820-45-44", company: "", request: "Стекло двери задней правой VW Polo 2019", shortRequest: "VW Polo · стекло двери", status: "won", time: "09:15", unread: 0, revenue: 12600, source: "Повторный", city: "Балашиха", assignee: "Алексей", avatar: "АС", color: "blue", lastSeen: "был 21 мин назад", businessConnectionId: "bc_8492••••718" },
    { id: "A-5122", name: "Роман Громов", username: "@gromov_r", phone: "+7 926 433-80-55", company: "", request: "Установка лобового стекла Mazda 6", shortRequest: "Mazda 6 · установка", status: "lost", time: "вчера", unread: 0, revenue: 0, source: "Telegram", city: "Москва", assignee: "AI-менеджер", avatar: "РГ", color: "orange", lastSeen: "был вчера", businessConnectionId: "bc_8492••••718" }
  ],
  messages: {
    "A-5128": [
      { direction: "incoming", text: "Здравствуйте! Нужно лобовое стекло на Kia Rio 2018, желательно с датчиком дождя.", time: "10:36" },
      { direction: "outgoing", text: "Здравствуйте, Кирилл! Подскажите, у вас оригинальное стекло или уже меняли? Проверю совместимые варианты.", time: "10:37" },
      { direction: "incoming", text: "Стекло ещё родное. VIN могу прислать.", time: "10:39" },
      { direction: "outgoing", text: "Да, пришлите VIN — подберу точную комплектацию и сразу посчитаю установку.", time: "10:40" },
      { direction: "incoming", text: "XWEHC512BG000184. И сколько обычно занимает замена?", time: "10:42" }
    ],
    "A-5127": [
      { direction: "incoming", text: "Добрый день. Есть заднее стекло на Solaris 2020?", time: "10:22" },
      { direction: "outgoing", text: "Добрый день! Есть два варианта. Уточните, нужен оригинал или рассмотрите качественный аналог?", time: "10:23" },
      { direction: "incoming", text: "Рассмотрю аналог, главное с хорошим обогревом.", time: "10:28" }
    ]
  },
  analytics: {
    days: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"],
    requests: [34, 43, 38, 57, 61, 76, 84],
    sources: [
      { label: "Telegram — личные чаты", value: 68 },
      { label: "Повторные клиенты", value: 19 },
      { label: "Рекомендации", value: 13 }
    ]
  }
};

