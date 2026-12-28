# NEXORA MASTER — Telegram bot

Separate Telegram bot module for the NEXORA marketplace. It reuses the existing Supabase marketplace categories and request table; it does not overwrite the existing `master-mozhet-telegram` function.

## Features
- Client service requests with category, city, district, description, name, phone and explicit consent.
- Provider onboarding leads with service categories and explicit consent.
- Admin notifications.
- Uses the existing marketplace commission setting (10%); order completion and settlement still require the marketplace's verified order workflow.
- Nationwide city input; the client enters their city manually.

## Deploy
Deploy `supabase/functions/nexora-master-telegram/index.ts` as an Edge Function named `nexora-master-telegram` with JWT verification disabled (Telegram validates the webhook secret header in the function).

Set these secrets in Supabase Dashboard > Edge Functions > Secrets:
- `NEXORA_MASTER_TELEGRAM_BOT_TOKEN` — token from a NEW bot created with @BotFather.
- `NEXORA_MASTER_WEBHOOK_SECRET` — random 32+ character secret using only letters, digits, underscore or hyphen.
- `NEXORA_MASTER_ADMIN_CHAT_ID` — Telegram chat ID for admin notifications.

Supabase provides `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` (or `SUPABASE_SECRET_KEYS`) to Edge Functions.

After setting secrets, configure Telegram webhook:
```bash
curl -X POST "https://api.telegram.org/bot<NEW_BOT_TOKEN>/setWebhook" \
  -d "url=https://eqqdkhvyeplfhfkxzwsb.supabase.co/functions/v1/nexora-master-telegram" \
  -d "secret_token=<NEXORA_MASTER_WEBHOOK_SECRET>"
```

Check function health with GET on the function URL. The response should show `configured: true`.

## Important
The bot currently collects and stores leads. Provider approval, automatic matching/dispatch, order completion verification and commission collection are next-stage workflows. No commission is automatically charged or guaranteed by this intake bot.
