# BON VOYAGE Vercel Preview Deployment

## Current Preview

The Preview is deployed from the `vercel-preview-prep` branch of `karts34/Bon-voyage`.

| Service | Public Preview URL | Project root |
| --- | --- | --- |
| Next.js frontend | https://bon-voyage-git-vercel-preview-prep-sarakarthika4-1788.vercel.app | `frontend` |
| FastAPI backend | https://bon-voyage-api-git-vercel-preview-prep-sarakarthika4-1788.vercel.app | `backend` |

Both projects retain Vercel Authentication on by default. Deployment Protection Exceptions make only the two Preview branch aliases above public; individual deployment URLs and other branches remain protected. The Production Branch is `production-release-approval-required`. The Production environment has not been configured or deployed. Production release still requires separate approval.

The API project is connected to a Neon Free PostgreSQL database in the Vercel `iad1` region. The existing Alembic migrations are applied through revision `de5c2c5dea83` (33 application tables). The explicitly invoked Preview catalog seeder added 11 destinations, 24 attractions, 15 accommodations, and illustrative route/schedule data. It created no user accounts or fixed demonstration administrator. These records are labelled demonstration data and are not live transport offers or confirmed schedules.

## Verification completed

- Frontend homepage and login route returned HTTP 200; the deployed pages rendered the BON VOYAGE brand, images, and login form.
- API `/api/v1/health` returned `status: ok` with `environment: preview`.
- A database-backed location search returned Salem; destination, attraction, and accommodation queries returned seeded records.
- Journey search for Salem to Chennai returned six illustrative options.
- An OPTIONS preflight from the exact frontend Preview origin returned HTTP 200 with that origin in `Access-Control-Allow-Origin`.
- Latest source commit pushed to the branch: `7432a9f` (`chore: trigger BON VOYAGE preview build`). The latest frontend and API Git deployments were Ready Preview deployments.

Authentication routes and login UI are deployed, but a real account signup/login flow has not been exercised with a user account. Do not use a fixed demo administrator in Preview or Production.

## External integrations not configured

The live status endpoint currently reports `INTEGRATION_PENDING`; zero external transport providers are configured. The app labels current prices, schedules, routes, and stays as estimates or demonstration content. No live rail, bus, flight, metro, hotel, traffic, or weather data is claimed. AI uses the configured deterministic/local behavior until an approved AI provider and its backend-only key are supplied. Firebase authentication, managed Redis, map provider keys, and authorized booking partners are also not verified/configured as live services.

## Vercel project configuration

Two Vercel projects share the GitHub repository:

- `bon-voyage`: Next.js, root directory `frontend`.
- `bon-voyage-api`: FastAPI, root directory `backend`; `backend/index.py` exposes `app.main:app` as the ASGI app.

Both projects use `production-release-approval-required` as their Production Branch. Do not push to that branch, use `--prod`, promote a Preview deployment, configure Production secrets, or make a Production deployment public until separately approved.

Preview environment variables are stored in Vercel, not in Git:

- API project: `APP_ENV=preview`, `DEBUG=false`, unique `SECRET_KEY`, Neon `DATABASE_URL`, and exact frontend-origin `CORS_ORIGINS`.
- Frontend project: `NEXT_PUBLIC_API_BASE_URL` points to the public API branch alias plus `/api/v1`. This public URL is not a credential.

Never put backend secrets in the frontend project or a `NEXT_PUBLIC_` variable. Local `.env*`, Vercel linkage and credential files, database files, and virtual environments are excluded from Git and deployment bundles.

## Database and Preview data

The Preview database is separate from any existing database. PostgreSQL is sufficient; the schema currently has no spatial columns and does not require PostGIS. Vercel Marketplace / Neon Free provisioning was authorized for Preview. Do not enable a paid upgrade without approval.

Preview and Production startup do not create schemas or seed accounts. Apply schema changes using Alembic. The regular `seed_database()` helper can create fixed demo users and administrators; do not run it in hosted environments. The Preview-only catalog seeder refuses to operate on a non-empty catalog and creates no users. Do not run it in Production.

## Required environment variables

Configure secrets in the appropriate Vercel project and environment only.

| Variable | Project | Purpose |
| --- | --- | --- |
| `APP_ENV=preview`, `DEBUG=false` | API | Preview runtime mode and disabled debug mode |
| `SECRET_KEY` | API | Unique random signing key, at least 32 characters |
| `DATABASE_URL` | API | Managed PostgreSQL connection URL; never expose to the browser |
| `CORS_ORIGINS` | API | Exact allowed HTTPS frontend origins, no wildcard |
| `NEXT_PUBLIC_API_BASE_URL` | Frontend | Public HTTPS API base ending in `/api/v1` |
| `OPENAI_API_KEY`, `GEMINI_API_KEY` | API, conditional | Only when deliberately enabling the selected AI provider |
| Provider, Firebase, Redis, map, and booking settings | Relevant project, conditional | Add only after an authorized, working integration is available |

Flutter release builds can use the deployed API by passing `--dart-define=API_BASE_URL=https://bon-voyage-api-git-vercel-preview-prep-sarakarthika4-1788.vercel.app/api/v1`. Local emulator defaults remain for development.

## Production gate

Before considering Production, separately approve the release, configure reviewed Production-only secrets and database, apply migrations to the intended target after verifying its identity, set exact Production CORS origins, configure any real external providers, and review Vercel build/runtime logs and provider limits. Do not copy the Preview database URL or demonstration catalog into Production by accident.
