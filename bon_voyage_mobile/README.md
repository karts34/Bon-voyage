# BON VOYAGE 2.0 — Native Flutter Android Application

**Tagline:** *One Journey. Every Possibility.*
**Theme:** Midnight Aurora 2.0 (`#05091B` deep midnight canvas, `#4169FF` electric blue, `#7955FF` aurora violet, `#35D5F2` cyan highlights)
**Application ID:** `com.bonvoyage.travel`

## 1. Architecture & Shared Backend

This Flutter Android application (`bon_voyage_mobile/`) connects directly to the existing BON VOYAGE FastAPI backend (`../backend/`) and runs alongside the Next.js 15 web application (`../frontend/`) without replacing or modifying either.

- **State Management:** `flutter_riverpod`
- **Routing:** `go_router` with persistent 5-tab `StatefulShellRoute.indexedStack` (`Home | Compare | AI | My Trips | Profile`)
- **HTTP Client:** `dio` with `Authorization: Bearer` header injection and timeout retries
- **Secure Storage:** `flutter_secure_storage` (JWT token) + `shared_preferences` (language, offline itinerary cache, recent searches, reduced-motion accessibility)
- **Languages:** English (`en`), Tamil (`ta`), Hindi (`hi`)
- **Offline Support:** Generated/saved itineraries cache locally and remain readable offline

## 2. Running Locally

### Start the BON VOYAGE Backend (`localhost:8000`)
```bash
cd ../backend
uvicorn app.main:app --host 0.0.0.0 --port 8000
```

### Android Emulator (`10.0.2.2:8000`)
The default `AppConfig.apiBaseUrl` points to `http://10.0.2.2:8000/api/v1`, which resolves cleanly to the host machine from an Android Emulator:
```bash
flutter pub get
flutter gen-l10n
flutter run
```

### Physical Android Device (LAN IP or Tunnel)
Pass `--dart-define=API_BASE_URL=...` pointing to your machine's LAN IP or HTTPS tunnel URL:
```bash
flutter run --dart-define=API_BASE_URL=http://192.168.1.50:8000/api/v1
```

## 3. Quality Checks & APK Build

```bash
flutter doctor -v
flutter pub get
flutter analyze
flutter test
flutter build apk --debug
```

## 4. Release Signing & Google Play Store AAB

Release builds enforce HTTPS in `AppConfig.assertSafeReleaseConfig()`. Before building an Android App Bundle (`.aab`) for Play Store distribution:

1. Generate an upload keystore:
   ```bash
   keytool -genkey -v -keystore android/app/upload-keystore.jks -keyalg RSA -keysize 2048 -validity 10000 -alias bonvoyage
   ```
2. Create `android/key.properties` (git-ignored) with `storePassword`, `keyPassword`, `keyAlias`, and `storeFile`.
3. Build the signed release AAB with your production HTTPS API endpoint:
   ```bash
   flutter build appbundle --release --dart-define=API_BASE_URL=https://api.bonvoyage.example/api/v1
   ```
