// Mocked Gmail inbox for the demo. In production this comes from Gmail API (read-only scope),
// filtered to booking confirmations. All names and numbers are made up.

export type Email = { id: string; from: string; subject: string; date: string; icon: "plane" | "home" | "ticket"; body: string };

export const DEMO_USER = {
  name: "Andrei Ionescu",
  email: "andrei.ionescu.demo@example.com",
};

export const INBOX: Email[] = [
  {
    id: "flight-out",
    from: "ITA Airways <noreply@ita-airways.example>",
    subject: "Your booking is confirmed: Munich → Venice, AZ 1491",
    date: "2026-11-02",
    icon: "plane",
    body: `Booking reference: QX7P2L
Passengers: Mr Andrei Ionescu, Mrs Elena Ionescu, Miss Sofia Ionescu (child, 3 years)
Flight AZ 1491, Friday 11 December 2026
Depart Munich (MUC) 08:55, arrive Venice Marco Polo (VCE) 10:05
Baggage: 2 x 23kg checked bags, 1 cabin bag per adult. Stroller travels free.`,
  },
  {
    id: "airbnb",
    from: "Airbnb <automated@airbnb.example>",
    subject: "Reservation confirmed: Chalet with Dolomites view, Cortina d'Ampezzo",
    date: "2026-11-03",
    icon: "home",
    body: `You're going to Cortina d'Ampezzo!
Check-in: Fri, 11 Dec 2026 from 15:00
Checkout: Tue, 15 Dec 2026 by 10:00
Guests: 2 adults, 1 infant
Address: Via del Castello 12, 32043 Cortina d'Ampezzo BL, Italy
Note from host: in December the road up is often snowy. Winter tyres or chains are required by law.`,
  },
  {
    id: "flight-back",
    from: "ITA Airways <noreply@ita-airways.example>",
    subject: "Your booking is confirmed: Venice → Munich, AZ 1494",
    date: "2026-11-02",
    icon: "plane",
    body: `Booking reference: QX7P2L
Passengers: Mr Andrei Ionescu, Mrs Elena Ionescu, Miss Sofia Ionescu (child, 3 years)
Flight AZ 1494, Tuesday 15 December 2026
Depart Venice Marco Polo (VCE) 19:40, arrive Munich (MUC) 20:50`,
  },
  {
    id: "skipass",
    from: "Dolomiti Superski <tickets@dolomitisuperski.example>",
    subject: "Your ski passes: 2 adults, 3 days",
    date: "2026-11-10",
    icon: "ticket",
    body: `Order 55120. 2 adult ski passes, Cortina d'Ampezzo, valid 12–14 December 2026.
Tip: ski rental is available in town, or bring your own.`,
  },
];
