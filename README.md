# DopeSindu Chords Manager

A standalone band workspace for managing songs, lyrics, chord sheets, setlists and live performances. The application is based on the Vibes Band Manager feature set and uses a separate DopeSindu brand and deployment.

## Application

- React 18 + Vite
- Tailwind CSS 4
- Supabase Auth, Postgres and Realtime
- Supabase Edge Function for the AI chord workflow
- React Router and Lucide icons

## Run locally

```bash
cd dopesindu-web/web
npm install
cp .env.example .env
npm run dev
```

Set the environment values in `.env`:

- `VITE_SUPABASE_URL`: URL of the **new DopeSindu Supabase project**
- `VITE_SUPABASE_ANON_KEY`: publishable/anon key for that project

Never commit a real `.env` file, service-role key, AI provider key or other secret.

## Database setup

Run the SQL files in `/database` in numerical order in the new Supabase project's SQL editor. Review each migration before running it. Enable the required Supabase Realtime publication and configure Google OAuth redirect URLs in the new Supabase project before enabling those features.

## AI chord function

Deploy `supabase/functions/jamjam-convert/index.ts` to the new Supabase project. Configure its required secrets in Supabase Functions settings; do not put provider secrets in frontend environment variables.

## Deployment

For Netlify, set the base directory to `dopesindu-web/web`, the build command to `npm run build`, and the publish directory to `dist`. Add the two Vite Supabase environment variables in the hosting dashboard.

## Important

This repository contains the application source and database migrations only. It does not contain Vibes production credentials or a preconfigured DopeSindu backend. DopeSindu must use its own Supabase project, OAuth settings, storage buckets, function secrets and hosting environment.
