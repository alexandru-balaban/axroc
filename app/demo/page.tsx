"use client";
import { useState } from "react";
import { Phone } from "@/components/ui";
import { Welcome, GoogleChooser, GoogleConsent, Scan, BookingScreen, Confirmed, Lot, Pinned, Key } from "@/components/screens";
import type { Trip, PreparedBooking, LotCar } from "@/lib/types";

type Step = "welcome" | "google" | "consent" | "scan" | "book" | "confirmed" | "checkin" | "pinned" | "arrived" | "key";

export default function Demo() {
  const [step, setStep] = useState<Step>("welcome");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [booking, setBooking] = useState<PreparedBooking | null>(null);
  const [reservationId, setReservationId] = useState("");
  const [pinned, setPinned] = useState<LotCar | null>(null);
  const [car, setCar] = useState<LotCar | null>(null);

  const skip =
    step === "confirmed" ? { label: "jump to 24h before pickup", to: "checkin" as Step }
    : step === "pinned" ? { label: "jump to landing in Venice", to: "arrived" as Step }
    : step === "key" ? { label: "start over", to: "welcome" as Step }
    : null;

  return (
    <Phone dark={step === "welcome" || step === "key"} onSkip={skip ? () => setStep(skip.to) : undefined} skipLabel={skip?.label}>
      {step === "welcome" && <Welcome onNext={() => setStep("google")} />}
      {step === "google" && <GoogleChooser onPick={() => setStep("consent")} onBack={() => setStep("welcome")} />}
      {step === "consent" && <GoogleConsent onAllow={() => setStep("scan")} onBack={() => setStep("welcome")} />}
      {step === "scan" && <Scan onDone={(t) => { setTrip(t); setStep("book"); }} />}
      {step === "book" && trip && (
        <BookingScreen trip={trip} onBooked={(b, id) => { setBooking(b); setReservationId(id); setStep("confirmed"); }} />
      )}
      {step === "confirmed" && booking && <Confirmed b={booking} reservationId={reservationId} onNext={() => setStep("checkin")} />}
      {step === "checkin" && trip && booking && <Lot trip={trip} b={booking} mode="checkin" onTake={(c) => { setPinned(c); setStep("pinned"); }} />}
      {step === "pinned" && pinned && <Pinned car={pinned} onNext={() => setStep("arrived")} />}
      {step === "arrived" && trip && booking && <Lot trip={trip} b={booking} mode="arrived" pinned={pinned} onTake={(c) => { setCar(c); setStep("key"); }} />}
      {step === "key" && car && <Key car={car} reservationId={reservationId} />}
    </Phone>
  );
}
