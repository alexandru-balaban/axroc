# axroc · SIXT challenge, hackaTUM 2026

**Your trip is already in your inbox. You rent the car you're looking at.**

1. **Connect Google:** the AI reads travel confirmation emails (flights, Airbnb, ski passes) and builds the trip: where you land, when, how many people, bags and where you're going. Every field shows its source email.
2. **Booking card:** add a note like a text message ("we have a 3-year-old, my wife drives too"). The AI turns it into SIXT extras and picks one protection package with a reason. The agent then runs the real **SIXT MCP** booking flow (10 calls), and "Book" confirms it: pay at pickup.
3. **24h check-in:** see the cars expected on the lot and pin a favourite, like choosing a plane seat.
4. **On the lot:** "The DS 4 you saw isn't here", so pick from the cars that are actually there. The AI explains how each one fits your group.
5. **Phone key:** the key lands in your wallet. Walk up, tap, unlocked.
6. **Walk-around video:** after unlocking, film a 20-second circle around the car. Damage (in the demo: a dent on the rear bumper) is saved to the car's condition record with a photo and timestamp, so it's never charged to you. Demo clip: `public/walkaround/`, report: `lib/condition.ts`.

## Run it

```bash
npm install
cp .env.example .env.local   # add LLM_GW_API_KEY for real AI; without it, rule-based fallbacks are used
npm run dev                  # http://localhost:3000
```

- `SIXT_MCP_MOCK=1` uses recorded responses (offline). Default `0` hits the real stage MCP: real test reservations, nothing charged. **Please cancel test bookings** (`POST /api/booking/cancel`).
- The MCP is stateless JSON-RPC over HTTP; calls are spaced 1.1s apart to respect the 60 requests/min limit.

## What's real vs mocked

| Real | Mocked |
| --- | --- |
| SIXT MCP: location search, offers, draft booking, mileage, protection, add-ons, driver, summary, confirm, cancel | Gmail inbox (`lib/inbox.ts`), production would use Gmail API read-only |
| LLM gateway: inbox → trip, note → add-ons, per-car fit reasons | Live lot (`lib/lot.ts`), built from the real offers of your booking |
| | SIXT ID (`lib/profile.ts`), wallet key, unlock |

## Code map

- `lib/mcp.ts`: SIXT MCP client (+ mock mode with fixtures recorded from the stage server)
- `lib/booking.ts`: the agent: runs the 10-step booking flow from a trip and a note
- `lib/ai.ts`: LLM prompts + deterministic fallbacks (trip extraction, add-ons, protection, fit reasons)
- `lib/lot.ts`: mocked parking lot
- `app/api/*`: route handlers; `components/screens.tsx`: all phone screens
