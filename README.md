# BON VOYAGE — AI-Powered Multimodal Travel Intelligence Platform

**Tagline:** *One Journey. Every Possibility.*  
**Brand Message:** *All Transport. All Prices. One AI.*

BON VOYAGE unifies multi-transport comparison, multimodal door-to-door route planning, grounded AI travel assistance, interactive trip budgeting, destination guides, accommodation discovery, and day-by-day itinerary generation inside the **Midnight Aurora** design system.

---

## Official Brand Assets

The official BON VOYAGE globe and airplane brand assets are organized in `frontend/public/brand/`:
- `frontend/public/brand/bon-voyage-logo.png` — Full official logo (`1024×576`, original aspect ratio preserved)
- `frontend/public/brand/bon-voyage-icon.png` — Derived compact square app icon (`512×512`)
- `frontend/public/brand/favicon.png` — Derived favicon (`64×64`)

---

## Project Folder Structure

```
bon-voyage/
├── frontend/                  # Next.js 15 + React 19 + TypeScript + Tailwind CSS (Midnight Aurora)
│   ├── public/
│   │   ├── brand/             # Official brand assets (bon-voyage-logo.png, bon-voyage-icon.png, favicon.png)
│   │   ├── images/            # Transport, destinations, hotels, onboarding, illustrations
│   │   ├── manifest.json      # PWA Web App Manifest
│   │   └── sw.js              # Offline Service Worker
│   ├── src/
│   │   ├── app/               # App Router pages (Public, Auth, Travel, Personal, Admin, System States)
│   │   ├── components/        # Reusable UI, layouts, maps, charts, transport, admin
│   │   ├── lib/               # Typed API client, i18n (en, ta, hi), formatters
│   │   ├── stores/            # Auth & app context + TanStack Query provider
│   │   └── styles/tokens.css  # Midnight Aurora CSS variables
│   └── tests/                 # Vitest unit tests & Playwright responsive tests
├── backend/                   # FastAPI + SQLAlchemy 2.0 + Alembic + Pydantic
│   ├── app/
│   │   ├── api/v1/            # REST endpoints (auth, travel, personal, admin)
│   │   ├── ai/                # Grounded multilingual AI travel assistant
│   │   ├── core/              # Settings, structured logging, rate limiter
│   │   ├── database/          # SQLAlchemy session & demonstration seed script
│   │   ├── models/            # 30+ relational models
│   │   ├── providers/         # Provider-independent adapters & honest health reports
│   │   ├── recommendation/    # Deterministic weighted scoring engine (40/30/20/10)
│   │   ├── routing/           # Multimodal route generator & transfer feasibility validator
│   │   ├── schemas/           # Request/response validation schemas
│   │   ├── security/          # bcrypt password hashing, JWT, Firebase verification, RBAC
│   │   └── services/          # Budget optimizer & AI itinerary generator
│   ├── migrations/            # Alembic migration environment
│   └── tests/                 # Pytest API & domain tests
├── database/seed/             # Seed documentation & demonstration notes
├── docs/                      # Deployment, API integration, Firebase, Maps & Android guides
├── docker-compose.yml         # PostgreSQL/PostGIS + Redis + Backend + Frontend
└── .env.example               # Placeholder environment variable template
```

---

## Quick Local Setup

### 1. Backend (FastAPI)

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
# Optional: copy ..\.env.example to .env and configure PostgreSQL or keep local SQLite default
uvicorn app.main:app --reload --port 8000
```

- OpenAPI Swagger Docs: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/api/v1/health`

### 2. Frontend (Next.js)

```powershell
cd frontend
npm install
npm run dev
```

- App URL: `http://localhost:3000`
- Component Showcase: `http://localhost:3000/design-system`

### 3. Demo Accounts (Seeded Automatically)

- **Traveler:** `traveler@bonvoyage.in` / `Traveler@BonVoyage2026!`
- **Admin:** `admin@bonvoyage.in` / `Admin@BonVoyage2026!`

*(Demo data is clearly labelled `DEMONSTRATION` or `ESTIMATED`. Live partner APIs require authorized credentials.)*

---

## Running Tests

### Backend (Pytest)
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

### Frontend (TypeScript, Vitest, Production Build)
```powershell
cd frontend
npm run typecheck
npm test
npm run build
```
