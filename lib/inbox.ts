// Mocked Gmail inbox for the demo. In production this comes from the Gmail API (read-only scope).
// It is a realistic mix: the Rome trip confirmations sit between work mail, newsletters and spam,
// and `lib/vacation-filter.ts` decides which ones the trip planner is allowed to read.
// All names, numbers and addresses are made up.

export type EmailIcon = "plane" | "home" | "ticket" | "mail";
export type Email = { id: string; from: string; subject: string; date: string; icon: EmailIcon; body: string };

export const DEMO_USER = {
  name: "Andrei Ionescu",
  email: "andrei.ionescu.demo@example.com",
};

export const INBOX: Email[] = [
  // ------------------------------------------------------------ the trip
  {
    id: "flight-out",
    from: "ITA Airways <noreply@ita-airways.example>",
    subject: "Your booking is confirmed: Munich → Rome, AZ 433",
    date: "2026-11-02",
    icon: "plane",
    body: `Booking reference: QX7P2L
Passengers: Mr Andrei Ionescu, Mrs Elena Ionescu, Miss Sofia Ionescu (child, 3 years)
Flight AZ 433, Friday 11 December 2026
Depart Munich (MUC) 08:30, arrive Rome Fiumicino (FCO) 10:05
Baggage: 2 x 23kg checked bags, 1 cabin bag per adult. Stroller travels free.
Online check-in opens 24 hours before departure.`,
  },
  {
    id: "airbnb",
    from: "Airbnb <automated@airbnb.example>",
    subject: "Reservation confirmed: Sunny flat with terrace in Monteverde, Rome",
    date: "2026-11-03",
    icon: "home",
    body: `You're going to Rome!
Check-in: Fri, 11 Dec 2026 from 14:00
Checkout: Tue, 15 Dec 2026 by 10:00
Guests: 2 adults, 1 infant
Address: Via Fonteiana 48, 00152 Roma RM, Italy
Note from host: the historic centre is a ZTL (limited traffic zone) with cameras, so please don't drive in.
Street parking is tight, a small car is much easier. There is a garage two streets away.`,
  },
  {
    id: "flight-back",
    from: "ITA Airways <noreply@ita-airways.example>",
    subject: "Your booking is confirmed: Rome → Munich, AZ 434",
    date: "2026-11-02",
    icon: "plane",
    body: `Booking reference: QX7P2L
Passengers: Mr Andrei Ionescu, Mrs Elena Ionescu, Miss Sofia Ionescu (child, 3 years)
Flight AZ 434, Tuesday 15 December 2026
Depart Rome Fiumicino (FCO) 19:40, arrive Munich (MUC) 21:15`,
  },
  {
    id: "tickets",
    from: "GetYourGuide <tickets@getyourguide.example>",
    subject: "Your tickets: Day trip to Tivoli, Villa d'Este & Hadrian's Villa",
    date: "2026-11-10",
    icon: "ticket",
    body: `Booking confirmed. Order GYG-55120.
Self-guided entry tickets for 2 adults (children under 6 free), Saturday 12 December 2026.
Tivoli is about 40 minutes east of Rome by car. Free parking at Villa Adriana.`,
  },

  // ------------------------------------------------------------ everything else
  {
    id: "work-sprint",
    from: "Jira <jira@acme-corp.example>",
    subject: "[ACME-1412] Sprint 48 planning: please estimate your tickets",
    date: "2026-11-24",
    icon: "mail",
    body: `Hi Andrei,
Sprint 48 starts Monday. You have 6 unestimated tickets in the backlog.
Please add story points before the planning meeting on Monday 10:00.`,
  },
  {
    id: "work-colleague",
    from: "Markus Weber <markus.weber@acme-corp.example>",
    subject: "Re: Q4 review deck",
    date: "2026-11-25",
    icon: "mail",
    body: `Hey, I'm on a flight to Hamburg tomorrow morning for the client workshop, so can we move our sync to Thursday?
I left comments on slides 4–9 of the Q4 review deck. The revenue chart still uses the old numbers.
Cheers, Markus`,
  },
  {
    id: "work-calendar",
    from: "Google Calendar <calendar-notification@google.example>",
    subject: "Invitation: Team offsite planning @ Wed 2 Dec 2026 14:00 (CET)",
    date: "2026-11-26",
    icon: "mail",
    body: `Lena Fischer has invited you to a meeting.
Team offsite planning, Wed 2 Dec 2026 14:00–15:00 (CET), Room Isar / Google Meet.
Agenda: budget, venue shortlist, dates for Q1. Accept / Decline / Maybe`,
  },
  {
    id: "work-hr",
    from: "ACME HR <hr@acme-corp.example>",
    subject: "Reminder: submit your remaining vacation days for 2026",
    date: "2026-11-20",
    icon: "mail",
    body: `Dear colleagues,
please enter any remaining vacation days for 2026 in Personio by 30 November.
Unused days of more than 5 will expire at year end.`,
  },
  {
    id: "promo-airline",
    from: "Lufthansa <newsletter@lufthansa.example>",
    subject: "Flash sale: fly to Rome, Barcelona and Lisbon from €49",
    date: "2026-11-27",
    icon: "mail",
    body: `Only this weekend: our best prices to Europe's sunniest cities.
Book by Sunday and travel until March. Limited seats.
You are receiving this newsletter because you signed up for Miles & More offers. Unsubscribe.`,
  },
  {
    id: "shopping",
    from: "Amazon <shipment-tracking@amazon.example>",
    subject: "Your order has been dispatched: Travel stroller, foldable",
    date: "2026-11-21",
    icon: "mail",
    body: `Order #302-5518842 has been dispatched and will arrive on Tuesday.
Track your package in Your Orders.`,
  },
  {
    id: "bank",
    from: "N26 <no-reply@n26.example>",
    subject: "Your monthly statement for November is ready",
    date: "2026-11-28",
    icon: "mail",
    body: `Your account statement for November 2026 is now available in the app.
Card payment ITA AIRWAYS 742.80 EUR, AIRBNB * HMQ2 612.00 EUR, REWE 84.12 EUR.`,
  },
  {
    id: "school",
    from: "Kita Sonnenschein <info@kita-sonnenschein.example>",
    subject: "Christmas party on 18 December & closing days",
    date: "2026-11-19",
    icon: "mail",
    body: `Dear parents, our Christmas party is on 18 December at 15:00.
The Kita is closed from 23 December to 6 January.`,
  },
  {
    id: "spam",
    from: "Prize Center <winner@lucky-prize.example>",
    subject: "Congratulations! You've won a FREE holiday to the Maldives",
    date: "2026-11-28",
    icon: "mail",
    body: `Click here to claim your free vacation before it expires! Act now, limited time offer.
Just pay a small processing fee.`,
  },
];
