# NEXORA

**Intelligence in motion.**

NEXORA is an independent project building a connected ecosystem of practical AI tools for people, entrepreneurs and businesses.

## Explore

- **[Public landing page](https://dzhamal35.github.io/nexora/)**
- **[NEXORA Business concept demo](https://dzhamal35.github.io/nexora/demo.html)**
- [Product roadmap](ROADMAP.md)
- [MVP specification](MVP_SPEC.md)

## Product direction

The first product is **NEXORA Business**: a focused workspace for independent barbershops and beauty salons to manage customer enquiries, services and appointments.

## Repository structure

- `index.html`, `demo.html` — static GitHub Pages concept site and demo.
- `src/app` — Next.js application scaffold for the real product.
- `src/lib/supabase` — Supabase browser and server clients.
- `supabase/migrations` — PostgreSQL schema and row-level-security migrations.
- `.env.example` — names of required public application environment variables (no secrets).

## Run the application locally

Requirements: Node.js 20.9+ and npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. The current dashboard uses clearly labelled fictional sample data. It is not connected to a live customer database yet.

## Backend configuration still required

1. Create a Supabase project on the Free plan.
2. Copy the project URL and publishable/anon key into `.env.local`.
3. Apply the SQL migrations in `supabase/migrations` in order.
4. Configure authentication redirect URLs for the final production domain.
5. Connect the repository to Vercel and add the same public environment variables there.

Never commit `.env.local`, database passwords, Supabase service-role keys, or other private credentials. The service-role key must never be exposed in browser code.

## Deployment status

The static concept site is configured for GitHub Pages. The Next.js application source is scaffolded in this repository but **has not yet been deployed**. Supabase project creation and Vercel deployment remain pending. The interactive demo is not a production service.

Planned capabilities are not shipped features until they are connected, tested and verified.

## License

No open-source license has been assigned yet. All rights are reserved by the repository owner unless a separate license is added.
