# Admin Dashboard

## Setup

1. Create `.env` from `.env.example`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
2. Install deps:
   - `npm install`
3. Run:
   - `npm run dev`

## Access control

This UI expects the logged-in user to have `profiles.role = 'admin'`.

