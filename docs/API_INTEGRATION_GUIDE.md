# External Travel Provider API Integration Guide

BON VOYAGE uses a provider-independent adapter layer (`backend/app/providers/adapters.py`) with strict data status attribution:

- `LIVE_VERIFIED` — Successfully retrieved from an authorized live API.
- `ESTIMATED` — Distance- or heuristic-calculated estimate.
- `DEMONSTRATION` — Pre-seeded illustrative data (e.g., Salem → Chennai demo).
- `STALE` — Cached data older than freshness threshold.
- `UNAVAILABLE` — Provider unconfigured or offline (displayed honestly to users).

## Connecting Authorized Providers

Set the corresponding environment variables in `.env`:

| Category | Environment Variables |
|---|---|
| Railway | `RAILWAY_API_BASE_URL`, `RAILWAY_API_KEY` |
| Bus Operators | `BUS_API_BASE_URL`, `BUS_API_KEY` |
| Airlines | `FLIGHT_API_BASE_URL`, `FLIGHT_API_KEY` |
| Urban Metro | `METRO_GTFS_FEED_URL` |
| Routing Engine | `ROUTING_ENGINE_URL`, `ROUTING_API_KEY` |
| Accommodation | `HOTEL_API_BASE_URL`, `HOTEL_API_KEY` |
| Weather & Traffic | `WEATHER_API_KEY`, `TRAFFIC_API_KEY` |
| AI LLM (Optional) | `AI_PROVIDER`, `OPENAI_API_KEY` or `GEMINI_API_KEY` |

Never scrape restricted services or invent API keys.
