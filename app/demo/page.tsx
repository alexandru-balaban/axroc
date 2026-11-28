"use client";
import { useState } from "react";
import { Phone } from "@/components/ui";
import { type AttachInfo, Welcome, Voice, TripConfirm, GoogleChooser, GoogleConsent, Scan, BookingScreen, Confirmed, Lot, Pinned, Key, WalkAround } from "@/components/screens";
import type { Trip, PreparedBooking, LotCar } from "@/lib/types";

type Step = "welcome" | "voice" | "trip" | "google" | "consent" | "scan" | "book" | "confirmed" | "checkin" | "pinned" | "arrived" | "key" | "walk";

export default function Demo() {
  const [step, setStep] = useState<Step>("welcome");
  const [trip, setTrip] = useState<Trip | null>(null);
  const [transcript, setTranscript] = useState("");
  const [attached, setAttached] = useState<AttachInfo | undefined>();
  const [booking, setBooking] = useState<PreparedBooking | null>(null);
  const [reservationId, setReservationId] = useState("");
  const [pinned, setPinned] = useState<LotCar | null>(null);
  const [car, setCar] = useState<LotCar | null>(null);
  const [recorded, setRecorded] = useState(false);
  const [inWallet, setInWallet] = useState(false);
  const [walkRecording, setWalkRecording] = useState(true);

  const skip =
    step === "confirmed" ? { label: "jump to 24h before pickup", to: "checkin" as Step }
    : step === "pinned" ? { label: "jump to landing", to: "arrived" as Step }
    : step === "key" && recorded ? { label: "start over", to: "welcome" as Step }
    : null;

  return (
    <Phone dark={step === "welcome" || step === "key" || (step === "walk" && walkRecording)} onSkip={skip ? () => setStep(skip.to) : undefined} skipLabel={skip?.label}>
      {step === "welcome" && <Welcome onVoice={() => setStep("voice")} onGmail={() => { setTranscript(""); setStep("google"); }} />}
      {step === "voice" && <Voice onDone={(t, said, files) => { setTrip(t); setTranscript(said); setAttached(files); setStep("trip"); }} />}
      {step === "trip" && trip && <TripConfirm trip={trip} transcript={transcript} files={attached} onDone={(t) => { setTrip(t); setStep("book"); }} />}
      {step === "google" && <GoogleChooser onPick={() => setStep("consent")} onBack={() => setStep("welcome")} />}
      {step === "consent" && <GoogleConsent onAllow={() => setStep("scan")} onBack={() => setStep("welcome")} />}
      {step === "scan" && <Scan onDone={(t) => { setTrip(t); setStep("book"); }} />}
      {step === "book" && trip && (
        <BookingScreen trip={trip} transcript={transcript} onBooked={(b, id, t) => { setBooking(b); setReservationId(id); setTrip(t); setStep("confirmed"); }} />
      )}
      {step === "confirmed" && booking && <Confirmed b={booking} reservationId={reservationId} onNext={() => setStep("checkin")} />}
      {step === "checkin" && trip && booking && <Lot trip={trip} b={booking} mode="checkin" onTake={(c) => { setPinned(c); setStep("pinned"); }} />}
      {step === "pinned" && pinned && <Pinned car={pinned} onNext={() => setStep("arrived")} />}
      {step === "arrived" && trip && booking && <Lot trip={trip} b={booking} mode="arrived" pinned={pinned} onTake={(c) => { setCar(c); setStep("key"); }} />}
      {step === "key" && car && <Key key={String(recorded)} car={car} reservationId={reservationId} recorded={recorded} onWalkAround={() => setStep("walk")} validFrom={booking?.summary.pickup_at} validUntil={booking?.summary.return_at} inWallet={inWallet} onAddToWallet={() => setInWallet(true)} />}
      {step === "walk" && car && <WalkAround car={car} reservationId={reservationId} onPhase={setWalkRecording} onDone={() => { setRecorded(true); setStep("key"); }} />}
    </Phone>
  );
}
