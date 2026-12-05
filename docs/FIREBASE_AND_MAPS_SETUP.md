# Firebase Authentication & Maps Configuration

## Firebase Authentication
1. Create a Firebase project and enable Email/Password and Google Sign-In providers.
2. Set frontend env vars in `frontend/.env.local`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
3. Set backend service account vars in `.env`:
   - `FIREBASE_PROJECT_ID`
   - `FIREBASE_CLIENT_EMAIL`
   - `FIREBASE_PRIVATE_KEY`
4. Backend `POST /api/v1/auth/firebase` verifies Firebase ID tokens via `firebase-admin`. When unconfigured, local bcrypt + JWT authentication remains active without faking Google logins.

## Maps & Routing
- Interactive dark Midnight Aurora route visualization renders locally via `RouteMap` (`frontend/src/components/maps/RouteMap.tsx`) and is compatible with OpenStreetMap / MapLibre GL tile URLs via `NEXT_PUBLIC_MAP_STYLE_URL` and `NEXT_PUBLIC_MAPTILER_KEY`.
- Respect third-party tile provider rate limits and attribution requirements in production.
