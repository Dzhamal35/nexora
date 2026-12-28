import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const BOT_TOKEN = Deno.env.get("NEXORA_MASTER_TELEGRAM_BOT_TOKEN") ?? "";
const WEBHOOK_SECRET = Deno.env.get("NEXORA_MASTER_WEBHOOK_SECRET") ?? "";
const ADMIN_CHAT_ID = Deno.env.get("NEXORA_MASTER_ADMIN_CHAT_ID") ?? "";
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ??
  (Deno.env.get("SUPABASE_SECRET_KEYS")
    ? JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS")!).default
    : "");

type Session = { chat_id: string; state: string; data: Record<string, unknown> };
const CONSENT_VERSION = "2026-12-28-v1";

async function telegram(method: string, body: Record<string, unknown>) {
  const response = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok || !result.ok) throw new Error(`Telegram ${method} failed: ${JSON.stringify(result)}`);
  return result;
}

async function database(path: string, init: RequestInit = {}) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SERVICE_KEY,
      Authorization: `Bearer ${SERVICE_KEY}`,
      "content-type": "application/json",
      Prefer: "return=representation",
      ...(init.headers ?? {}),
    },
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Database request failed (${response.status}): ${body}`);
  return body ? JSON.parse(body) : [];
}

async function getSession(chatId: string): Promise<Session> {
  const rows = await database(`nexora_master_sessions?chat_id=eq.${encodeURIComponent(chatId)}&select=*`);
  return rows[0] ?? { chat_id: chatId, state: "idle", data: {} };
}
async function saveSession(chatId: string, state: string, data: Record<string, unknown>) {
  await database("nexora_master_sessions?on_conflict=chat_id", {
    method: "POST",
    headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
    body: JSON.stringify({ chat_id: chatId, state, data, updated_at: new Date().toISOString() }),
  });
}
async function send(chatId: string, text: string, extra: Record<string, unknown> = {}) {
  return telegram("sendMessage", { chat_id: chatId, text, ...extra });
}
const menu = {
  inline_keyboard: [
    [{ text: "🛠 Заказать услугу", callback_data: "request" }],
    [{ text: "👷 Стать мастером", callback_data: "provider" }],
    [{ text: "ℹ️ Как это работает", callback_data: "about" }],
  ],
};
async function categories() {
  return await database("marketplace_categories?is_active=eq.true&select=id,name&order=name.asc");
}
async function showCategories(chatId: string, mode: "request" | "provider") {
  const rows = await categories();
  await saveSession(chatId, mode === "request" ? "request_category" : "provider_categories", {});
  const keyboard = rows.map((row: { id: string; name: string }) => [
    { text: row.name, callback_data: `cat:${row.id}` },
  ]);
  if (mode === "provider") keyboard.push([{ text: "Готово", callback_data: "provider_categories_done" }]);
  await send(chatId, mode === "request" ? "Выберите нужную услугу:" : "Выберите услуги, которые вы выполняете. Нажмите «Готово», когда закончите:", {
    reply_markup: { inline_keyboard: keyboard },
  });
}
function asString(value: unknown, max: number) {
  return String(value ?? "").trim().slice(0, max);
}
async function begin(chatId: string) {
  await saveSession(chatId, "idle", {});
  await send(chatId, "Добро пожаловать в NEXORA MASTER 🇷🇺\n\nПомогаем клиентам находить мастеров по всей России. Комиссия платформы — 10% от подтверждённой стоимости выполненного заказа.", { reply_markup: menu });
}
async function handleText(chatId: string, text: string) {
  if (text === "/start" || text === "Главное меню") return begin(chatId);
  if (text === "/cancel") {
    await saveSession(chatId, "idle", {});
    return send(chatId, "Действие отменено. Чтобы начать заново, нажмите /start.", { reply_markup: menu });
  }
  if (text === "/master") return showCategories(chatId, "provider");

  const session = await getSession(chatId);
  const data = session.data ?? {};
  switch (session.state) {
    case "request_city":
      data.city = asString(text, 100);
      await saveSession(chatId, "request_district", data);
      return send(chatId, "Укажите район, адресный ориентир или напишите «Не важно».");
    case "request_district":
      data.district = asString(text, 120);
      await saveSession(chatId, "request_description", data);
      return send(chatId, "Опишите задачу и желаемые сроки. Не указывайте лишние персональные данные.");
    case "request_description":
      data.description = asString(text, 2000);
      if (String(data.description).length < 10) return send(chatId, "Добавьте немного подробностей (не менее 10 символов).");
      await saveSession(chatId, "request_name", data);
      return send(chatId, "Как к вам обращаться?");
    case "request_name":
      data.customer_name = asString(text, 100);
      await saveSession(chatId, "request_phone", data);
      return send(chatId, "Отправьте телефон сообщением или нажмите кнопку ниже.", {
        reply_markup: { keyboard: [[{ text: "📱 Отправить мой номер", request_contact: true }], [{ text: "/cancel" }]], resize_keyboard: true, one_time_keyboard: true },
      });
    case "request_phone":
      data.phone = asString(text, 40);
      if (String(data.phone).replace(/\D/g, "").length < 7) return send(chatId, "Проверьте номер телефона и отправьте ещё раз.");
      await saveSession(chatId, "request_consent", data);
      return send(chatId, "Для отправки заявки подтвердите согласие на обработку персональных данных и связь по заказу.", {
        reply_markup: { remove_keyboard: true, inline_keyboard: [[{ text: "✅ Согласен, отправить заявку", callback_data: "request_consent_yes" }], [{ text: "Отмена", callback_data: "cancel" }]] },
      });
    case "provider_business":
      data.business_name = asString(text, 120);
      await saveSession(chatId, "provider_contact", data);
      return send(chatId, "Как вас зовут?");
    case "provider_contact":
      data.contact_name = asString(text, 100);
      await saveSession(chatId, "provider_phone", data);
      return send(chatId, "Укажите номер телефона для связи.");
    case "provider_phone":
      data.phone = asString(text, 40);
      if (String(data.phone).replace(/\D/g, "").length < 7) return send(chatId, "Проверьте номер и отправьте ещё раз.");
      await saveSession(chatId, "provider_city", data);
      return send(chatId, "В каком городе или регионе вы работаете?");
    case "provider_city":
      data.city = asString(text, 100);
      await saveSession(chatId, "provider_description", data);
      return send(chatId, "Кратко опишите опыт, услуги и районы выезда.");
    case "provider_description":
      data.description = asString(text, 1500);
      await saveSession(chatId, "provider_consent", data);
      return send(chatId, "Подтвердите согласие на обработку контактных данных для рассмотрения заявки мастера.", {
        reply_markup: { inline_keyboard: [[{ text: "✅ Согласен, отправить", callback_data: "provider_consent_yes" }], [{ text: "Отмена", callback_data: "cancel" }]] },
      });
    default:
      return send(chatId, "Выберите действие в меню или нажмите /start.", { reply_markup: menu });
  }
}
async function handleCallback(query: any) {
  const chatId = String(query.message?.chat?.id ?? "");
  const action = String(query.data ?? "");
  await telegram("answerCallbackQuery", { callback_query_id: query.id });
  if (!chatId) return;
  if (action === "request") return showCategories(chatId, "request");
  if (action === "provider") {
    await showCategories(chatId, "provider");
    return;
  }
  if (action === "about") return send(chatId, "1. Клиент отправляет заявку.\n2. NEXORA MASTER подбирает подходящих исполнителей.\n3. Клиент согласует стоимость и сроки напрямую.\n4. После выполнения заказа фиксируется комиссия 10%.\n\nПлатформа не гарантирует заказ или доход; мастера проходят проверку перед допуском.");
  if (action === "cancel") {
    await saveSession(chatId, "idle", {});
    return send(chatId, "Отменено. Нажмите /start, чтобы вернуться в меню.");
  }
  if (action.startsWith("cat:")) {
    const id = action.slice(4);
    const all = await categories();
    const category = all.find((item: { id: string }) => item.id === id);
    if (!category) return send(chatId, "Категория не найдена. Нажмите /start.");
    const session = await getSession(chatId);
    const data = session.data ?? {};
    if (session.state === "provider_categories") {
      const selected = Array.isArray(data.categories) ? data.categories as string[] : [];
      if (!selected.includes(category.name)) selected.push(category.name);
      data.categories = selected;
      await saveSession(chatId, "provider_categories", data);
      return send(chatId, `Добавлено: ${category.name}. Выберите ещё или нажмите «Готово».`);
    }
    await saveSession(chatId, "request_city", { category_id: id, category_name: category.name });
    return send(chatId, "В каком городе или населённом пункте нужен мастер?");
  }
  if (action === "provider_categories_done") {
    const session = await getSession(chatId);
    const data = session.data ?? {};
    if (!Array.isArray(data.categories) || !(data.categories as string[]).length) return send(chatId, "Выберите хотя бы одну услугу.");
    await saveSession(chatId, "provider_business", data);
    return send(chatId, "Название вашей компании или имя мастера (если работаете самостоятельно)?");
  }
  if (action === "request_consent_yes") {
    const session = await getSession(chatId);
    const d = session.data ?? {};
    if (!d.category_id || !d.city || !d.description || !d.customer_name || !d.phone) {
      await saveSession(chatId, "idle", {});
      return send(chatId, "Не хватает данных. Начните заново: /start.");
    }
    const rows = await database("marketplace_requests", {
      method: "POST",
      body: JSON.stringify({
        category_id: d.category_id,
        customer_name: d.customer_name,
        phone: d.phone,
        city: d.city,
        district: d.district ?? null,
        description: d.description,
        consent_at: new Date().toISOString(),
        consent_version: CONSENT_VERSION,
        status: "new",
      }),
    });
    const request = rows[0];
    await saveSession(chatId, "idle", {});
    await send(chatId, `✅ Заявка принята! Номер: ${String(request.id).slice(0, 8)}\nУслуга: ${d.category_name}\nГород: ${d.city}\nМы сообщим о дальнейших шагах.`, { reply_markup: { remove_keyboard: true } });
    if (ADMIN_CHAT_ID) await send(ADMIN_CHAT_ID, `🆕 Заявка NEXORA MASTER\nID: ${request.id}\n${d.category_name}\n${d.customer_name}, ${d.phone}\n${d.city}, ${d.district ?? "без района"}\n${d.description}`);
    return;
  }
  if (action === "provider_consent_yes") {
    const session = await getSession(chatId);
    const d = session.data ?? {};
    if (!d.business_name || !d.contact_name || !d.phone || !d.city || !Array.isArray(d.categories)) {
      await saveSession(chatId, "idle", {});
      return send(chatId, "Не хватает данных. Начните заново: /start.");
    }
    const rows = await database("nexora_master_provider_leads", {
      method: "POST",
      body: JSON.stringify({
        telegram_chat_id: chatId,
        business_name: d.business_name,
        contact_name: d.contact_name,
        phone: d.phone,
        city: d.city,
        service_categories: d.categories,
        description: d.description ?? "",
        consent_at: new Date().toISOString(),
      }),
    });
    await saveSession(chatId, "idle", {});
    await send(chatId, `✅ Заявка мастера принята. Номер: ${String(rows[0].id).slice(0, 8)}. После проверки мы свяжемся с вами.`);
    if (ADMIN_CHAT_ID) await send(ADMIN_CHAT_ID, `👷 Новая заявка мастера\nID: ${rows[0].id}\n${d.business_name}\n${d.contact_name}, ${d.phone}\n${d.city}\nУслуги: ${(d.categories as string[]).join(", ")}\n${d.description ?? ""}`);
  }
}
Deno.serve(async (req: Request) => {
  if (req.method === "GET") return Response.json({
    service: "nexora-master-telegram",
    configured: Boolean(BOT_TOKEN && WEBHOOK_SECRET && SUPABASE_URL && SERVICE_KEY),
  });
  if (req.method !== "POST") return new Response("Method not allowed", { status: 405 });
  if (!BOT_TOKEN || !WEBHOOK_SECRET || !SUPABASE_URL || !SERVICE_KEY) {
    return Response.json({ error: "NEXORA MASTER bot secrets are not configured" }, { status: 503 });
  }
  if (req.headers.get("x-telegram-bot-api-secret-token") !== WEBHOOK_SECRET) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const update = await req.json();
    if (update.callback_query) await handleCallback(update.callback_query);
    else if (update.message?.chat?.id) {
      const chatId = String(update.message.chat.id);
      if (update.message.contact?.phone_number) {
        const session = await getSession(chatId);
        const data = session.data ?? {};
        data.phone = update.message.contact.phone_number;
        await saveSession(chatId, session.state === "request_phone" ? "request_consent" : session.state, data);
        if (session.state === "request_phone") {
          await send(chatId, "Подтвердите согласие на обработку персональных данных и связь по заказу.", {
            reply_markup: { remove_keyboard: true, inline_keyboard: [[{ text: "✅ Согласен, отправить заявку", callback_data: "request_consent_yes" }], [{ text: "Отмена", callback_data: "cancel" }]] },
          });
        }
      } else {
        await handleText(chatId, String(update.message.text ?? ""));
      }
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("NEXORA MASTER update failed", error);
    return Response.json({ ok: false }, { status: 200 });
  }
});
