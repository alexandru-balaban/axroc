"use client";
import { useState } from "react";
import { Phone } from "@/components/ui";
import { type AttachInfo, Welcome, Voice, TripConfirm, GoogleChooser, GoogleConsent, Scan, BookingScreen, Confirmed, Lot, Key, WalkAround } from "@/components/screens";
import type { Trip, PreparedBooking, LotCar } from "@/lib/types";
import type { Choices } from "@/lib/offers-request";

type Step = "welcome" | "voice" | "trip" | "google" | "consent" | "scan" | "book" | "confirmed" | "arrived" | "key" | "walk";

export default function Demo() {
  // Every forward move is pushed onto a history, so Back returns to whichever screen led here (voice or Gmail path).
  const [history, setHistory] = useState<Step[]>(["welcome"]);
  const step = history[history.length - 1];
  const setStep = (to: Step) => setHistory((h) => (to === "welcome" ? ["welcome"] : [...h, to]));
  const back = () => setHistory((h) => (h.length > 1 ? h.slice(0, -1) : h));
  // The first screen has nowhere to go back to.
  const canGoBack = history.length > 1;
  const [trip, setTrip] = useState<Trip | null>(null);
  const [transcript, setTranscript] = useState("");
  const [note, setNote] = useState("");
  const [choices, setChoices] = useState<Choices | undefined>();
  const [attached, setAttached] = useState<AttachInfo | undefined>();
  const [booking, setBooking] = useState<PreparedBooking | null>(null);
  const [reservationId, setReservationId] = useState("");
  const [car, setCar] = useState<LotCar | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [inWallet, setInWallet] = useState(false);
  const [walkRecording, setWalkRecording] = useState(true);
  // Demo: book a VW in the BMW i4's class, then offer the i4 beside it on the lot for a small surcharge.
  const [demoVW, setDemoVW] = useState(false);
  // Flights only come up when the trip actually has one (from the emails, a ticket, or what was said)
  const flight = trip?.flightNumber && trip.flightNumber.source.kind !== "missing" && trip.flightNumber.source.kind !== "assumed" ? trip.flightNumber.value || undefined : undefined;

  const skip =
    step === "confirmed" ? { label: flight ? "jump to landing" : "jump to pickup", to: "arrived" as Step }
    : step === "key" ? { label: "start over", to: "welcome" as Step }
    : null;

  return (
    <Phone dark={step === "welcome" || step === "key" || (step === "walk" && walkRecording)} onSkip={skip ? () => setStep(skip.to) : undefined} skipLabel={skip?.label} onBack={canGoBack ? back : undefined}>
      {step === "welcome" && <Welcome onVoice={() => setStep("voice")} onGmail={() => { setTranscript(""); setStep("google"); }} />}
      {step === "voice" && <Voice demoVW={demoVW} onDemoVW={() => setDemoVW((v) => !v)} onDone={(t, said, files, c) => { setTrip(t); setTranscript(said); setAttached(files); setChoices(c); setStep("trip"); }} />}
      {step === "trip" && trip && <TripConfirm trip={trip} transcript={transcript} files={attached} choices={choices} onDone={(t, n) => { setTrip(t); setNote(n); setStep("book"); }} />}
      {step === "google" && <GoogleChooser onPick={() => setStep("consent")} onBack={() => setStep("welcome")} />}
      {step === "consent" && <GoogleConsent onAllow={() => setStep("scan")} onBack={() => setStep("welcome")} />}
      {step === "scan" && <Scan onDone={(t, c) => { setTrip(t); setChoices(c); setTranscript(""); setAttached(undefined); setStep("trip"); }} />}
      {step === "book" && trip && (
        <BookingScreen trip={trip} transcript={transcript} note={note} search={choices} demoVW={demoVW} onBooked={(b, id, t) => { setBooking(b); setReservationId(id); setTrip(t); setStep("confirmed"); }} />
      )}
      {step === "confirmed" && booking && <Confirmed b={booking} reservationId={reservationId} flight={flight} onNext={() => setStep("arrived")} />}
      {step === "arrived" && trip && booking && <Lot trip={trip} b={booking} search={choices} flight={flight} demoVW={demoVW} onTake={(c) => { setCar(c); setRecorded(false); setStep("walk"); }} />}
      {step === "key" && car && <Key car={car} reservationId={reservationId} recorded={recorded} validFrom={booking?.summary.pickup_at} validUntil={booking?.summary.return_at} inWallet={inWallet} onAddToWallet={() => setInWallet(true)} />}
      {step === "walk" && car && <WalkAround car={car} reservationId={reservationId} onPhase={setWalkRecording} onDone={() => { setRecorded(true); setStep("key"); }} onSkip={() => setStep("key")} />}
    </Phone>
  );
}
