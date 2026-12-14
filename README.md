# Wanderly — Adaptive AI Travel Command Center

Wanderly pairs AI itinerary planning (Groq + OpenTripMap) with 16-day weather disruption detection (Open-Meteo), indoor swap suggestions, multi-currency budget tracking, and multi-user Supabase PostgreSQL persistence with Row Level Security and live Realtime sync.

## Prerequisites
- Node.js (v20+ recommended)
- Groq API key (`GROQ_API_KEY`)
- OpenTripMap API key (`OPENTRIPMAP_API_KEY`)
- Supabase project with Google OAuth enabled (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`)

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` and populate:
   - `GROQ_API_KEY`
   - `OPENTRIPMAP_API_KEY`
   - `APP_URL="http://localhost:3000"`
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. Run [supabase/schema.sql](supabase/schema.sql) once in **Supabase Dashboard → SQL Editor** to create the tables, RLS policies, `authenticated` grants, and Realtime publication.
4. In **Supabase Dashboard → Authentication → URL Configuration**, set:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** `http://localhost:3000/auth/callback`
5. Start the development server (runs Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```

## Architecture & Deployment (Vercel)
- **Frontend:** React 19, TypeScript, Tailwind CSS v4, `react-router-dom`, `motion`, `recharts`.
- **Auth & Database:** Supabase Google OAuth + PostgreSQL with Row Level Security (`auth.uid() = user_id`), backend Bearer JWT verification (`src/server/authMiddleware.ts`), and live `postgres_changes` Realtime sync.
- **Vercel:** Configured via `vercel.json` and `api/index.ts`. Set the same environment variables in Vercel Project Settings and add your `https://<your-domain>.vercel.app/auth/callback` URL to Supabase Redirect URLs and Google Cloud OAuth origins.
