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
- Set `APP_ENV=preview` for the Preview environment and `APP_ENV=production` for Production. Both startup modes require secure database/CORS settings, run no DDL, and create no accounts.
- Run Alembic migrations against the hosted database before routing traffic to a new deployment.

Vercel's Python runtime supports ASGI applications such as FastAPI. Function execution is request-scoped and subject to configured plan duration, memory, file-descriptor, and package-bundle limits. This application currently performs its integrations in request handlers; do not add process-local durable queues, scheduled work, or persistent in-memory state to a serverless deployment.

## Environment variables

Configure backend values only in the API project's encrypted environment settings. Use production and preview values separately.

| Variable | Required | Notes |
| --- | --- | --- |
| `APP_NAME` | Optional | Defaults to `BON VOYAGE`; informational service name. |
| `APP_ENV` | Yes | Set to `preview` for Preview and `production` for Production; both use migration-managed schemas and strict deployment checks. |
| `DEBUG` | Yes | Set to `false`. Preview and Production startup reject debug mode. |
| `API_V1_PREFIX` | Optional | Defaults to `/api/v1`; keep this aligned with the frontend base URL. |
| `SECRET_KEY` | Yes | Unique random secret, at least 32 characters; never reuse the example or expose it to the browser. |
| `ALGORITHM`, `ACCESS_TOKEN_EXPIRE_MINUTES` | Optional | JWT signing algorithm and expiry; retain the supported algorithm and review expiry for the production authentication policy. |
| `DATABASE_URL` | Yes | Managed PostgreSQL URL using the existing `postgresql+psycopg://` driver form; use a pooled URL for Vercel runtime if the provider offers one. The checked-in schema has no spatial columns, so PostGIS is not currently required. |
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

No hosted PostgreSQL endpoint or credentials are present in this workspace, so an actual connection cannot be tested here. Create a new managed PostgreSQL database for Preview. The schema does not use PostGIS, so a standard PostgreSQL free tier is sufficient. Use the provider's pooled connection string for the Vercel runtime if available. Apply the existing Alembic revision from `backend/` only after confirming the target database name:

```powershell
Set-Location 'D:\BON VOYAGE\backend'
\.venv\Scripts\python.exe -c "from sqlalchemy import create_engine, text; from app.core.config import get_settings; e=create_engine(get_settings().DATABASE_URL); c=e.connect(); print(c.execute(text('SELECT current_database()')).scalar()); c.close(); e.dispose()"
\.venv\Scripts\python.exe -m alembic upgrade head
```

If the provider's pooler uses transaction pooling and does not support DDL through it, use its direct connection for migrations and the pooled connection for the running API. Keep both values in the ignored local `backend/.env` and encrypted Vercel Preview settings, never in Git or chat.

The existing migration is preserved. Preview and Production API startup never calls `create_all()` and never seeds records or fixed demo accounts; local development retains its existing setup.

The regular `seed_database()` routine can create fixed demonstration traveler and administrator accounts, so it must not run in Preview or Production. Preview can instead use the explicit `APP_ENV=preview` catalog seeder, which refuses to run against a non-empty database and inserts no users or demo admin account. Its schedules, accommodations, and schematic routes carry `DEMONSTRATION` status; they are illustrative estimates, not live provider data. Do not run this seeder in Production. A newly migrated Production database remains empty until reviewed real reference content is imported.

After verifying the Preview database is the new, empty project database and applying migrations, run the demo catalog seeder locally with the Preview connection available only in the local `backend/.env` file (which is ignored by Git):

```powershell
Set-Location 'D:\BON VOYAGE\backend'
\.venv\Scripts\python.exe -m alembic upgrade head
$env:APP_ENV = 'preview'
\.venv\Scripts\python.exe -m app.database.seed_preview_catalog
```

The local `backend/.env` should contain the Preview-only `DATABASE_URL`, a unique `SECRET_KEY` of at least 32 characters, `DEBUG=false`, and an exact HTTPS `CORS_ORIGINS` value. Do not put credentials in shell history, Git, screenshots, or chat. The seeder refuses to proceed if user, role, location, transport-mode, or accommodation rows already exist.

## Account connection sequence

The Git integration defaults the Production Branch to `main` when that branch exists. A push to the configured branch creates a Production deployment. Vercel also requires a selected Production Branch to exist in GitHub. To honor the separate Production approval, create each Vercel project without Git, set its Root Directory, and set its Ignore Build Step to `exit 0` before connecting Git. Push `production-release-approval-required` at the current `main` commit, connect the repository, then set that existing branch under Project Settings → Environments → Production → Branch Tracking. Keep the ignore step enabled until the branch and Preview variables are verified. Do not push commits to the hold branch or use `--prod`. Vercel documents that commits on all other branches are Preview deployments.

1. Sign in to Vercel with the GitHub account that owns `karts34/Bon-voyage`. Use Vercel's GitHub app authorization for this repository only.
2. Create a Neon project on its Free plan, choose a region near the API function region, and keep paid upgrades disabled. Neon currently advertises its Free plan at $0 with capped compute, storage, and egress; treat it as Preview capacity, not a production availability guarantee.
3. Create the Vercel projects without connecting Git using `npx vercel link` from each project directory: `backend` as `bon-voyage-api`, and `frontend` as `bon-voyage`. Set Root Directory to the corresponding folder and Ignore Build Step to `exit 0` in each project. Push the current `main` commit to a new `production-release-approval-required` branch, connect Git, then set that existing branch under Project Settings → Environments → Production → Branch Tracking. Keep the Production environment unconfigured and do not deploy with `--prod` or promote any deployment.
4. Configure the API project's Preview environment: `APP_ENV=preview`, `DEBUG=false`, a unique `SECRET_KEY`, the Neon PostgreSQL `DATABASE_URL`, and one explicit HTTPS `CORS_ORIGINS` value. Store values in Vercel's encrypted settings only. Add the database URL only to the API project, never the frontend.
5. Verify the new database target, apply the existing Alembic migrations, then explicitly run `python -m app.database.seed_preview_catalog` for clearly labeled demo catalog content. This seeder creates no users or demo administrator.
6. Connect both projects to `karts34/Bon-voyage` in Project Settings → Git. Set Root Directory to `backend` for the API and `frontend` for the web project. Authorize only this repository in GitHub. Ensure `vercel-preview-prep` is treated as a Preview branch. Do not change the Production Branch placeholder.
7. Set the frontend Preview `NEXT_PUBLIC_API_BASE_URL` to the actual HTTPS API project URL plus `/api/v1`. Set it before triggering the frontend Preview build. Deploy the API and frontend from `vercel-preview-prep`, and note their actual deployment URLs.
8. Set backend Preview `CORS_ORIGINS` to the exact HTTPS origin of the deployed frontend Preview (no path, wildcard, or trailing route), then redeploy the backend Preview. Verify CORS preflight and API requests using the actual URLs.
9. Leave the Production environment unconfigured and the Production Branch set to the unused placeholder. Production promotion still requires separate approval.

If Vercel's current UI requires connecting a Git repository as part of project creation, keep the Ignore Build Step set to `exit 0` before connecting it. Set the Production Branch to the existing hold branch before removing the ignore step. Never import or build `main` in a way that creates an unapproved Production deployment.

## Flutter API configuration

For Android release builds, supply the same actual HTTPS API base through Dart define. `AppConfig` already rejects a release build without HTTPS:

```powershell
flutter build apk --debug --dart-define=API_BASE_URL=https://<actual-api-host>/api/v1
```

Do not replace the development emulator defaults with an invented endpoint. The checked-in Flutter config retains separate local development defaults; the actual release API value remains a deployment input.

## Before enabling production traffic

1. Connect each project to the existing repository and set its root directory as above; do not force-push or replace the GitHub repository.
2. Provision hosted PostgreSQL (PostGIS is not currently needed) and, if needed, managed Redis, then apply Alembic migrations.
3. Populate the backend and frontend environment variables with actual values. Restrict `CORS_ORIGINS` to the exact deployed site origins.
4. Deploy Preview first. Verify `/api/v1/health`, browser CORS preflight, login/auth flows, search, comparison, modules and images against that preview and real services.
5. Review Vercel build/function logs and provider limits, then explicitly approve production promotion/public access.

No successful hosted deployment, hosted database connection, or external live-provider connectivity is claimed until those services have actually been configured and verified.
