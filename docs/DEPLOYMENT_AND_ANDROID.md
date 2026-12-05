# Deployment, Database Backup & Android Packaging Guide

## 1. Docker Compose (PostgreSQL + PostGIS + Redis + Full Stack)

```bash
cp .env.example .env
# Edit SECRET_KEY and database credentials before production launch
docker compose up --build -d
```

## 2. Database Migrations (Alembic)

```bash
cd backend
alembic upgrade head
```

### Backup & Recovery (PostgreSQL)

```bash
# Backup
pg_dump -U bonvoyage -h localhost -F c -f bonvoyage_backup.dump bonvoyage

# Restore
pg_restore -U bonvoyage -h localhost -d bonvoyage -c bonvoyage_backup.dump
```

## 3. PWA & Future Native Android Packaging

- The frontend ships with `public/manifest.json` and `public/sw.js` for installable PWA support and offline itinerary caching.
- **Recommended Android Packaging Path:** Wrap the production HTTPS URL with **Trusted Web Activity (TWA)** via Bubblewrap (`@bubblewrap/cli`) or **Capacitor** (`@capacitor/android`) to publish to Google Play while preserving push notifications, geolocation permissions, and native splash screens.
