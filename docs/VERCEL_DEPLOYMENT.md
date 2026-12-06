# BON VOYAGE Vercel Deployment Preparation

This repository is prepared for two Vercel projects connected to the same GitHub repository. No deployment has been created, no paid service has been enabled, and no production URL or credentials have been guessed.

## Vercel project settings

### Frontend project

- Project name: `bon-voyage`
- Root directory: `frontend`
- Framework preset: Next.js
- Install command: `npm ci`
- Build command: `npm run build`
- Output: let the Next.js preset select its default output
- Production environment: `NEXT_PUBLIC_API_BASE_URL=https://<actual-api-host>/api/v1`
- Set the same API URL for Preview only when a reachable preview API is configured. The URL is public by design; never put a credential in a `NEXT_PUBLIC_` variable.

### API project

- Project name: `bon-voyage-api`
- Root directory: `backend`
- Runtime: Vercel Python runtime; `index.py` exposes `app.main:app` as ASGI `app`.
- Dependency file: `requirements.txt`
- Supported API health check: `/api/v1/health`
- API docs: `/docs` and `/redoc`
- Run Alembic migrations against the hosted database before routing traffic to a new deployment. Production app startup deliberately does not create tables or insert demonstration seed data.

Vercel's Python runtime supports ASGI applications such as FastAPI. Function execution is request-scoped and subject to configured plan duration, memory, file-descriptor, and package-bundle limits. This application currently performs its integrations in request handlers; do not add process-local durable queues, scheduled work, or persistent in-memory state to a serverless deployment.

## Environment variables

Configure backend values only in the API project's encrypted environment settings. Use production and preview values separately.

| Variable | Required | Notes |
| --- | --- | --- |
| `APP_NAME` | Optional | Defaults to `BON VOYAGE`; informational service name. |
| `APP_ENV` | Yes | Set to `production` for production traffic. |
| `DEBUG` | Yes | Set to `false`. Production startup rejects debug mode. |
| `API_V1_PREFIX` | Optional | Defaults to `/api/v1`; keep this aligned with the frontend base URL. |
| `SECRET_KEY` | Yes | Unique random secret, at least 32 characters; never reuse the example or expose it to the browser. |
| `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional | JWT signing algorithm and expiry; retain the supported algorithm and review expiry for the production authentication policy. |
| `DATABASE_URL` | Yes | Managed PostgreSQL URL using the existing `postgresql+psycopg://` driver form; database must be reachable from the function and provide PostGIS if the selected schema requires it. Use the provider's pooled connection URL when available. |
| `DB_POOL_SIZE`, `DB_MAX_OVERFLOW`, `DB_POOL_RECYCLE_SECONDS` | Optional | Defaults are conservative per function process (`1`, `0`, and `1800`) for serverless Postgres connections; adjust based on the database pooler and measured concurrency. |
| `CORS_ORIGINS` | Yes | Comma-separated exact HTTPS frontend origins (for example, the actual production Vercel domain and approved custom domain); no wildcard, localhost, or preview wildcard. |
| `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` | Conditional | Required only if Firebase authentication is enabled. Store the private key only in the backend project. |
| `AI_PROVIDER` | Optional | Defaults to `deterministic`; configure only a supported provider if external AI is intentionally enabled. |
| `OPENAI_API_KEY`, `GEMINI_API_KEY` | Conditional | Secret backend-only credentials; add only for the selected provider. |
| `RAILWAY_API_BASE_URL`, `RAILWAY_API_KEY` | Conditional | Configure only with an authorized, working provider integration. |
| `BUS_API_BASE_URL`, `BUS_API_KEY` | Conditional | Configure only with an authorized, working provider integration. |
| `FLIGHT_API_BASE_URL`, `FLIGHT_API_KEY` | Conditional | Configure only with an authorized, working provider integration. |
| `METRO_GTFS_FEED_URL` | Conditional | Only if a real GTFS feed is selected. |
| `ROUTING_ENGINE_URL`, `ROUTING_API_KEY` | Conditional | Configure only when a reachable routing engine/provider is available. |
| `HOTEL_API_BASE_URL`, `HOTEL_API_KEY` | Conditional | Configure only with an authorized accommodation provider. |
| `WEATHER_API_KEY`, `TRAFFIC_API_KEY` | Conditional | Backend-only provider credentials; the current app can operate with deterministic/demo provider reporting when unset. |
| `REDIS_URL` | Optional | Only configure if a reachable managed Redis instance is actually used. Do not point production at a local service. |
| `NEXT_PUBLIC_API_BASE_URL` | Yes, frontend only | Real HTTPS API base ending in `/api/v1`. This is public configuration, not a secret. |
| `NEXT_PUBLIC_MAP_STYLE_URL` | Optional, frontend only | Public map style URL. |
| `NEXT_PUBLIC_MAPTILER_KEY` | Conditional, frontend only | Public browser key only; restrict it by domain and provider policy. Never put a privileged server key here. |
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Conditional, frontend only | Firebase web app settings, only if the frontend Firebase flow is enabled. Firebase rules and authorized domains must be configured in Firebase. |

The root `.env.example` contains placeholders and local-development defaults only. Copy values into the appropriate Vercel project settings; do not upload `.env` files.

## Database deployment

No hosted PostgreSQL endpoint or credentials are present in this workspace, so an actual connection cannot be tested here. Provision a PostgreSQL service with PostGIS support, restrict network access to the API deployment where possible, and use the provider's serverless/pooler connection string if offered. Back up any existing data before migration. Apply the existing Alembic revision from `backend/` using the production `DATABASE_URL`:

```powershell
Set-Location 'D:\BON VOYAGE\backend'
alembic upgrade head
```

The existing migration is preserved. The production API no longer calls `create_all()` or seeds sample records on cold start; development continues to initialize and seed its local database.

The current `seed_database()` routine also creates fixed demonstration traveler and administrator accounts, so production startup intentionally does not call it. A newly migrated production database will therefore have empty application tables until an explicitly reviewed content import is prepared. Do not run the demo seeder against production; prepare real reference content and a separate safe initialization process before expecting populated destination, route, and accommodation catalogs.

## Flutter API configuration

For Android release builds, supply the same actual HTTPS API base through Dart define. `AppConfig` already rejects a release build without HTTPS:

```powershell
flutter build apk --debug --dart-define=API_BASE_URL=https://<actual-api-host>/api/v1
```

Do not replace the development emulator defaults with an invented endpoint. The checked-in Flutter config retains separate local development defaults; the actual release API value remains a deployment input.

## Before enabling production traffic

1. Connect each project to the existing repository and set its root directory as above; do not force-push or replace the GitHub repository.
2. Provision hosted PostgreSQL/PostGIS and (if needed) managed Redis, then apply Alembic migrations.
3. Populate the backend and frontend environment variables with actual values. Restrict `CORS_ORIGINS` to the exact deployed site origins.
4. Deploy Preview first. Verify `/api/v1/health`, browser CORS preflight, login/auth flows, search, comparison, modules and images against that preview and real services.
5. Review Vercel build/function logs and provider limits, then explicitly approve production promotion/public access.

No successful hosted deployment, hosted database connection, or external live-provider connectivity is claimed until those services have actually been configured and verified.
