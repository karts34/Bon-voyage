# BON VOYAGE — Verified Test & Build Report

## Current Workspace Verification — 2026-12-06

This section records checks run directly in `D:\BON VOYAGE` during this session. Historical verification notes below refer to earlier runs and are not treated as current-session results.

### Verified
- Next.js: `npm run typecheck` passed; `npm test` passed (1 file, 4 tests); `npm run build` passed (57 routes).
- Flutter: `flutter analyze` passed with no issues; `flutter test` passed (8 tests); `flutter build apk --debug --no-pub` passed; `flutter build web --no-pub` passed.
- Backend: installed declared requirements into isolated `backend/.venv` with approval; `python -m pytest -v --tb=short` passed (13 tests, 5.56s); FastAPI started and health/docs/OpenAPI returned 200.
- APK archive: `bon_voyage_mobile/build/app/outputs/flutter-apk/app-debug.apk` exists (186,399,260 bytes; built 2026-12-06 12:36 local time) and contains an Android manifest, 15 DEX files, and 10 native libraries.
- Asset decoding: Sharp decoded all 86 WebP files across the website and Flutter image folders; none had invalid dimensions or decode errors.
- HTTP: FastAPI `/api/v1/health`, `/docs`, and `/openapi.json`, Next.js `/`, and Flutter Web preview `/` all returned 200 in the final check. The local dev servers are running on ports 8000, 3000, and 8085.
- Sampled hero, train, Chennai, and hotel WebP paths returned 200 with `image/webp` content type during the initial probe.

### Not verified or blocked
- No Android emulator or physical Android device is connected; `flutter emulators` reports no AVD sources. The APK was built and its archive inspected, but it was not installed or exercised on-device.
- Browser-level end-to-end flows were not exercised. Backend API tests cover auth ownership, admin RBAC, booking validation, trip and itinerary operations, route planning, comparison, budget, and AI.
- Visual screenshot comparison could not be completed because browser access was unavailable in the computer-use session. The six-panel reference image was inspected from Downloads, but no app screenshots were captured.
- Flutter Web build succeeded with non-blocking WebAssembly dry-run compatibility warnings from `flutter_secure_storage_web`; its standard JavaScript build completed.
- Live provider integrations remain dependent on external credentials and are not verified as live.

**Date:** 2026-12-06  
**Workspaces:** `C:\Users\Karthika S\.gemini\antigravity\scratch\bon-voyage` and `D:\BON VOYAGE`

## 1. Backend API Verification (`backend/`)
- **Unit & Integration Tests (`python -m pytest -v --tb=short`):** **13/13 passed** in `5.18s`.
- **Database Schema & Seed (`bonvoyage_dev.db`):** Updated all 11 destinations, Chennai landmarks, and 15 accommodation records to `.webp` asset URLs without dropping user or trip records.
- **Live Endpoints (`http://127.0.0.1:8000/api/v1`):**
  - `GET /health` -> `ok` (`BON VOYAGE`)
  - `GET /destinations` -> `11` destinations
  - `POST /journeys/compare` (`salem` -> `chennai`) -> `6` transport results
  - `POST /routes/plan` (`salem` -> `chennai`) -> `3` routes
  - `POST /budget/optimize` -> `estimated_total_inr=10606`
  - `GET /accommodation/search?destination=chennai` -> `3` stays
  - `POST /itineraries/generate` -> `3` days
  - `POST /ai/chat` -> `200 OK`
  - `GET /live/status` -> `8` provider statuses
  - `POST /bookings/redirect` -> `redirect_prepared`
  - `POST /auth/login` (`traveler@bonvoyage.in`) -> `200 OK` (`Arjun Krishnan`, `GET /trips` -> `1` trip)

## 2. Next.js Website Verification (`frontend/`)
- **TypeScript (`npm run typecheck`):** **0 errors**.
- **Unit Tests (`npm run test` / Vitest):** **4/4 passed** in `4.99s`.
- **Production Build (`npm run build`):** **57/57 routes compiled** cleanly with zero missing local image assets.

## 3. Native Flutter Android & Web Verification (`bon_voyage_mobile/`)
- **Toolchain (`flutter doctor -v`):** Flutter `3.44.6` (`D:\tools\flutter`), Dart `3.12.2`, OpenJDK `21.0.11+10` (`D:\tools\jdk-21`), Android SDK `36.1.0` (`D:\tools\android-sdk`), Chrome `158.0.8127.108`.
- **Static Analysis (`flutter analyze`):** **No issues found** (`6.0s`).
- **Automated Tests (`flutter test`):** **8/8 passed** (`All tests passed!`) across `models_and_utils_test.dart` and `aurora_widgets_test.dart`.
- **Web Build (`flutter build web`):** **Compiled cleanly** (`build\web`).
- **Debug APK (`flutter build apk --debug`):** **Built cleanly** (`40.5s`) at `bon_voyage_mobile\build\app\outputs\flutter-apk\app-debug.apk`.
- **Android Emulator / Physical Device Status:** `adb devices` showed no connected physical device and `flutter emulators` reported `Unable to find any emulator sources` (no AVD configured on host). Chrome preview (`http://localhost:8085`) ran cleanly connected to `http://127.0.0.1:8000/api/v1`.
