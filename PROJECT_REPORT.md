# Wanderly — Master Project Report

> **Adaptive AI Travel Command Center**  
> **Repository:** `Type-PrAsH/wanderly` (upstream `MihikA-02/Wanderly-AI-Travel-Assistant`)  
> **Report Date:** December 14, 2026

---

## 1. Executive Summary

**Wanderly** is a full-stack, multi-user AI travel planning and execution web application. It combines preference-tuned AI itinerary generation, real-world point-of-interest discovery, 16-day weather disruption detection with one-click indoor activity swaps, and a multi-currency expense ledger with locked historical exchange rates.

Each user authenticates via **Supabase Google OAuth**, with all workspace data isolated in **Supabase PostgreSQL** via **Row Level Security (RLS)**, verified on the backend via **JWT Bearer authentication**, and synchronized across tabs/devices via **Supabase Realtime**.

---

## 2. Technology Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8 | Component UI, strict typing, fast bundling |
| **Styling & Motion** | Tailwind CSS v4, `lucide-react`, `motion/react` | Dark-first command-center UI, icons, subtle transitions |
| **Routing** | `react-router-dom` | Public & protected multi-page URL routing |
| **Charts** | `recharts` | Budget category & spend visualizations |
| **Backend API** | Express 4 (`tsx` in dev, Vercel Serverless in prod) | REST + SSE streaming endpoints (`/api/*`) |
| **Authentication** | `@supabase/supabase-js` (Google OAuth, PKCE) | Session persistence, OAuth callback, JWT issuance |
| **Database & Sync** | Supabase PostgreSQL + RLS + Realtime | Multi-user persistence and live `postgres_changes` sync |
| **AI & Data APIs** | Groq, OpenTripMap, Open-Meteo | Itinerary/assistant AI, real POIs, geocoding & 16-day forecasts |
| **Deployment** | Vercel (`vercel.json` + `api/index.ts`) | Static CDN (`dist/`) + Serverless Functions (`/api/*`) |

---

## 3. Architecture Overview

```
Browser (React 19 + react-router-dom + Supabase Auth)
  ├── Public Routes (PublicLayout): /, /how-it-works, /login, /auth/callback
  └── Protected Routes (ProtectedRoute -> MainLayout):
        /dashboard, /plan, /trips, /trips/:id, /weather, /budget, /saved, /profile
          │
          ├── Authorization: Bearer <supabase_access_token>
          ▼
Express API (src/server/app.ts)
  ├── Local Dev/Prod: server.ts (Vite middleware / static dist/)
  └── Vercel Prod: api/index.ts (Serverless Function, maxDuration: 60s)
          │
          ├── requireAuth (src/server/authMiddleware.ts) -> validates JWT via Supabase
          ├── store.ts -> user-scoped Supabase client (PostgreSQL + RLS)
          └── External APIs: Groq, OpenTripMap, Open-Meteo
```

---

## 4. Application Routes & Pages

### Public Section (`src/components/layout/PublicLayout.tsx`)
* **`/` (`src/pages/Landing.tsx`):** Hero with live telemetry preview cards, capability strip, 3-system workflow overview, interactive Jaipur Day 01–03 rain-adaptation demo, locked FX ledger showcase, and auth-aware CTAs.
* **`/how-it-works` (`src/pages/HowItWorks.tsx`):** Detailed breakdown of the 3 core engines and 5-step guided trip builder.
* **`/login` (`src/pages/Login.tsx`):** Google OAuth sign-in screen with loading state, error handling, and automatic redirect if already authenticated.
* **`/auth/callback` (`src/pages/AuthCallback.tsx`):** Handles Supabase PKCE OAuth redirect and routes to the saved destination or `/dashboard`.

### Protected Workspace (`src/components/auth/ProtectedRoute.tsx` + `src/components/layout/MainLayout.tsx`)
* **`/dashboard` (`src/pages/Dashboard.tsx`):** Personalized greeting, KPI stat cards, smart alerts (weather, budget thresholds, light days), upcoming trips, and quick actions.
* **`/plan` (`src/pages/CreateTrip.tsx`):** 5-step guided wizard (`Destination` → `Dates & Telemetry` → `Budget & Currency` → `Travel Preferences` → `Live SSE Generation`).
* **`/trips` (`src/pages/MyTrips.tsx`):** Filterable trip cards grid and cross-trip budget comparison table.
* **`/trips/:id` (`src/pages/TripDetails.tsx`):** Deep-linkable itinerary with day tabs, weather cards, drag-and-drop activity reordering, add/edit/delete modals, OpenTripMap attraction search drawer, itinerary regeneration, and print/PDF export.
* **`/weather` (`src/pages/WeatherIntelligence.tsx`):** Forecast risk overview and one-click/bulk indoor activity replacements.
* **`/budget` (`src/pages/BudgetTracker.tsx`):** Budget utilization ring, category charts, multi-currency expense form, and expense ledger table.
* **`/saved` (`src/pages/SavedPlaces.tsx`):** Wishlist with category filters and direct assignment to any trip day.
* **`/profile` (`src/pages/Settings.tsx`):** Google-verified user profile card (`UserAvatar` with `referrerPolicy="no-referrer"` + initials fallback), Sign Out, regional/currency/temperature/theme settings, JSON export, and workspace reset.

---

## 5. Database Schema & Security (`supabase/schema.sql`)

All 8 tables reside in `public` with **Row Level Security (RLS)** enabled (`auth.uid() = user_id` / `auth.uid() = id`) and explicit `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated`:

1. **`profiles`** — `id` (PK, FK → `auth.users.id`), `email`, `full_name`, `avatar_url`, timestamps.
2. **`workspace_settings`** — `user_id` (PK, FK → `auth.users.id`), `home_currency`, `default_budget_currency`, `temperature_unit`, `theme`, `default_preferences` (JSONB), `notifications` (JSONB).
3. **`trips`** — `id` (PK), `user_id`, `destination`, `country`, `timezone`, `lat`, `lon`, `cover_image`, `start_date`, `end_date`, `total_budget`, `currency`, `preferences` (JSONB).
4. **`trip_days`** — `id`, `trip_id` (FK → `trips.id`), `user_id`, `day_number`, `date`, `label`, `weather` (JSONB).
5. **`activities`** — `id`, `trip_id`, `day_number`, `user_id`, `position`, `time_slot`, `title`, `description`, `category`, `setting` (`Indoor` | `Outdoor`), `duration_hours`, `estimated_cost`, `completed`, `notes`, `location_name`, `image_url`, `replaced_from_title`.
6. **`alternative_suggestions`** — `id`, `trip_id`, `user_id`, `for_activity_id`, `for_activity_title`, `day_number`, `title`, `description`, `reason`, `category`, `setting`, `duration_hours`, `estimated_cost`, `cost_difference`, `status` (`pending` | `accepted` | `rejected`).
7. **`expenses`** — `id`, `trip_id`, `user_id`, `description`, `original_amount`, `original_currency`, `converted_amount`, `base_currency`, `exchange_rate`, `conversion_date`, `category`, `date`, `notes`.
8. **`saved_places`** — `id`, `user_id`, `title`, `destination`, `country`, `category`, `setting`, `estimated_cost`, `currency`, `duration_hours`, `description`, `image_url`, `saved_at`.

* **Auto-Provisioning:** `handle_new_user()` trigger on `auth.users` creates `profiles` and `workspace_settings` on first Google sign-up.
* **Realtime:** `trips`, `activities`, `expenses`, and `saved_places` are published to `supabase_realtime` and subscribed to in `src/App.tsx`.
* **Backup:** Original local JSON data was backed up to `.data/backups/wayfarer-db.20261214-125739.json`.

---

## 6. External Integrations & Environment Variables

### Required `.env` / Vercel Variables
| Variable | Scope | Purpose |
| :--- | :--- | :--- |
| `GROQ_API_KEY` | Server-only | Groq Chat Completions (`openai/gpt-oss-120b`) |
| `OPENTRIPMAP_API_KEY` | Server-only | Real tourist attraction & indoor venue discovery |
| `VITE_SUPABASE_URL` | Frontend + Server | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Frontend + Server | Supabase public publishable key |
| `APP_URL` | Server / Metadata | Hosted application URL (`http://localhost:3000` or Vercel URL) |

* **Open-Meteo** (`geocoding-api.open-meteo.com` & `api.open-meteo.com`) requires no API key.
* `SUPABASE_SECRET_KEY` is intentionally **not** used in frontend or runtime server code.

---

## 7. Key Files Reference

* **Entrypoints:** [index.html](index.html), [src/main.tsx](src/main.tsx), [src/App.tsx](src/App.tsx), [server.ts](server.ts), [api/index.ts](api/index.ts), [vercel.json](vercel.json)
* **Auth & Routing:** [src/lib/supabase.ts](src/lib/supabase.ts), [src/context/AuthContext.tsx](src/context/AuthContext.tsx), [src/components/auth/ProtectedRoute.tsx](src/components/auth/ProtectedRoute.tsx), [src/utils/routes.ts](src/utils/routes.ts)
* **Backend Services:** [src/server/app.ts](src/server/app.ts), [src/server/authMiddleware.ts](src/server/authMiddleware.ts), [src/server/store.ts](src/server/store.ts), [src/server/groqService.ts](src/server/groqService.ts), [src/server/openTripMapService.ts](src/server/openTripMapService.ts)
* **Database:** [supabase/schema.sql](supabase/schema.sql)

---

## 8. Verification Status

* **TypeScript (`npm run lint`):** Passed (`tsc --noEmit`, exit code `0`).
* **Production Build (`npm run build`):** Passed (`vite build`, `dist/` generated).
* **API Auth Guard (`VERCEL=1`):** Unauthenticated `GET /api/workspace` confirmed returning `401 Unauthorized`.
* **Git Remotes:** `origin` preserved for `MihikA-02/Wanderly-AI-Travel-Assistant.git`; `prash` synced to `Type-PrAsH/wanderly.git` for Vercel deployment.
