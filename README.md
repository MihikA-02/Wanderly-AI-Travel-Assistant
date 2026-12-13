# Wayfarer — Adaptive AI Travel Command Center

Wayfarer pairs AI itinerary planning (Groq + OpenTripMap) with 16-day weather disruption detection (Open-Meteo), indoor swap suggestions, and multi-currency budget tracking.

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
3. In your Supabase Dashboard (**Authentication → URL Configuration**), set:
   - **Site URL:** `http://localhost:3000`
   - **Redirect URLs:** `http://localhost:3000/auth/callback`
4. Start the development server (runs Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```

## Current Architecture Note (Single-Workspace Storage)
- Frontend workspace routes (`/dashboard`, `/plan`, `/trips`, `/trips/:id`, `/weather`, `/budget`, `/saved`, `/profile`) are protected by Supabase Auth (`ProtectedRoute`).
- **Important Limitation:** Backend persistence currently uses a shared local JSON file (`.data/wayfarer-db.json` via `src/server/store.ts`) without backend JWT verification or per-user data isolation. Do not deploy this version as a multi-user production application until Supabase PostgreSQL persistence, Row Level Security (RLS), and backend JWT validation are implemented in the next phase.
