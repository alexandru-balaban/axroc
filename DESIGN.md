# DESIGN.md: SIXT "pick your car" app

The spec for rebuilding the web prototype (`/demo`) as a native app. The web version is the reference for look and flow. The backend (`app/api/*`) can be reused as is.

## 1. Principles

- **Operate mode.** This is a task app, not marketing. Every screen has one job and one primary button.
- **Orange is scarce.** `sixt` orange marks only the primary action, the current selection, "fits your group" on the lot, and the brand mark. Icons, chips and section titles are neutral.
- **No forms.** Information comes from the customer's voice, their emails, or their past rentals. Every field shows where it came from: *You said*, *Assumed*, or *From email*.
- **Honest money.** Every price shown comes from SIXT's API. Nothing is charged at booking; payment happens at check-in ("Take this car").

## 2. Tokens

| Role | Value | Use |
|---|---|---|
| `sixt` | `#FF5F00` | primary button, selection ring, "fits" cars, logo |
| `sixt-dark` | `#E05300` | pressed state of primary |
| `ink` | `#191919` | text, dark surfaces (welcome, key, recording) |
| `ink-2` | `#5D5A55` | secondary text (≥ 4.5:1 on paper) |
| `ink-3` | `#7C7872` | meta, captions (≥ 4.5:1 on white) |
| `line` | `#E7E4DF` | hairlines, input borders |
| `paper` | `#F4F3F0` | app canvas (warm, never pure gray) |
| `surface` | `#FFFFFF` | cards, sheets |
| success | `emerald-500 #10B981` | paid, unlocked, condition saved |
| warning | `amber-100 / amber-900` | "your car isn't here" banner |
| lot asphalt | `#262626` / lane `#303030` | parking map |

**Type** (Geist; on iOS, SF Pro works with the same scale):

| Role | Size / weight |
|---|---|
| Screen title | 28 / 900, UPPERCASE, tracking -0.02em, line-height 1.02 |
| Card title | 17–19 / 900 |
| Section title | 16 / 700, sentence case |
| Body | 15–16 / 400–500 |
| Secondary | 14 / 400 `ink-2` |
| Caption | 12–13 / 500 `ink-3` (12 is the minimum) |
| Prices | tabular numerals everywhere |

**Shape and depth:** cards have radius 20 and shadow `0 1px 2px rgba(25,25,25,.05), 0 4px 14px -6px rgba(25,25,25,.08)`. Buttons have radius 16, are 54 tall for primary, and at least 44 for secondary. Sheets have radius 28 at the top. Chips are fully rounded.

**Spacing:** 4-based scale. Screen padding is 20. Card padding is 16. Gap between cards is 12. Allow 20 below the title block.

**Motion:** 150–280 ms with `cubic-bezier(.16,1,.3,1)`. Entrances move 6px up and fade in. There is one signature moment per stage:
- the route line animating to the chosen car,
- the money moving Visa → SIXT,
- the "Dent detected" box (0.8 s).

All of these respect reduce-motion.

## 3. Components (in `components/`)

| Component | Notes |
|---|---|
| `Phone`, `Screen` | Scroll area with a pinned footer. `onReachEnd` fires when the content is scrolled to the bottom; it's used to unlock Book. |
| `Header` | SIXT mark, a 3-dot step indicator (steps 1–3), title, subtitle. No eyebrow labels. |
| `Btn` | Variants: primary (orange), dark, light, ghost. Disabled at 40% opacity. Loading shows an inline spinner plus a verb ("Talking to SIXT…"). |
| `Card` | White surface. Never put a card inside a card; inner tiles use `paper`. |
| `SourceChip` | Provenance: *You said* (mic), *Assumed* (dashed outline), *email* (mail icon). |
| `PickButton` | Toggle for offers. Unselected is an orange button; selected is orange tint with "✓ … selected · Undo". |
| `Stepper`, `EditBtn` | Quantity of extras; inline Edit/Done toggles. |
| `LotMap` (+ `CarTop`) | Top-down parking level drawn in SVG. Car silhouette sized by body type. Orange means it fits, grey means too small. Price badges. Route from "You". |
| `PriceSheet`, `PaymentSheet` | Bottom sheets. Payment phases: confirm → Face ID → transfer → paid. |

## 4. Flow and states

| # | Screen | Primary action | States to build |
|---|---|---|---|
| 1 | Welcome (dark) | **Tell me about your trip** · secondary: import from Gmail | n/a |
| 2 | Voice | **Plan my rental** | idle, listening (live transcript), typing fallback, example, thinking, mic blocked, error |
| 3 | Trip confirm | **Looks right** | read-only with provenance chips, edit form |
| 4 | Note | **Set up my rental** | quick-add chips |
| 5 | Preparing | n/a | 5-step progress list (≈10–15 s live) |
| 6 | Review | **Book · €X**, locked until scrolled to the end | upsell card (past rentals) + extra-day card, both toggles. While a pick is unapplied: **Update my rental · N changes**. Edit protection and extras. Price details sheet. Agent trace. Error. |
| 7 | Booked | Done | price details |
| 8 | Check-in (24h before) | **Pin the …** | lot loading skeleton |
| 9 | Pinned | OK | n/a |
| 10 | Lot (landed) | **Take this car · B14** | "the car you pinned was taken" banner, selected-car sheet with an AI fit reason |
| 11 | Check in & pay | **Pay €X** | confirm, Face ID, transfer, paid |
| 12 | Key (dark) | **Add to Apple Wallet** | not added / in Wallet, locked / unlocked toggle, walk-around offer / skipped / condition saved |
| 13 | Walk-around | stop recording | recording (side checklist, dent box), uploading, checking panels, report "Dent noted" |

## 5. Backend contract (reusable as is)

| Endpoint | In | Out |
|---|---|---|
| `POST /api/trip` | `{ transcript }`, or `{}` for the Gmail demo inbox | `Trip` with a source per field |
| `POST /api/booking/prepare` | `{ trip, note, options? }` where `options = { offerId?, packageId?, addOns? }` | `PreparedBooking`: offer, offers, protection, packages, add-ons, summary (incl. `price_breakdown`), `upsell`, `extraDay`, agent `trace` |
| `POST /api/booking/update` | `{ bookingId, packageId, addOns }` | new `summary` |
| `POST /api/booking/confirm` | `{ bookingId, agreedTotal, terms }` | `{ reservationId }` (real SIXT stage reservation) |
| `POST /api/booking/cancel` | `{ reservationId, confirmed, agreed? }` | cost, then cancelled |
| `POST /api/lot` | `{ trip, booked, offers }` | cars with spot, body, fits, price difference, AI reason |
| `POST /api/condition` | `{ reservationId, car, spot }` | condition report (mocked analysis) |

Types live in `lib/types.ts`. Set `SIXT_MCP_MOCK=1` for offline development.

**Mocked today:** Gmail inbox, rental history, lot data, SIXT ID / card, payment, wallet pass, unlock, damage analysis. The demo walk-around clip is a black BMW i4, and an i4 is always on the lot so the two match.

## 6. Native notes

- **Voice:** use `SFSpeechRecognizer` (iOS) or `SpeechRecognizer` (Android) instead of the Web Speech API.
- **Wallet:** build a real PassKit pass (`.pkpass`, signed). Car keys would need Apple's Car Key program; for now the pass is the visual and the unlock stays mocked.
- **Payment:** Apple Pay sheet (`PKPaymentAuthorizationController`) at check-in, plus a pre-authorisation for the deposit.
- **Walk-around:** `AVCaptureSession` recording with a live overlay. Run analysis on upload (vision model), or on-device for the side checklist.
- **Sheets:** use native bottom sheets with detents (price details, payment).
- **Lot map:** keep the SVG logic (spot grid + `CarTop` geometry). It ports directly to SwiftUI `Canvas` / Compose `Canvas`.
