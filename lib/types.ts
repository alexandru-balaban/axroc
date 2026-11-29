export type Source = { label: string; emailId?: string; kind?: "email" | "said" | "assumed" | "file" | "missing" };

export type Field<T> = { value: T; source: Source };

export type Branch = { id: string; title: string; type: string }; // a SIXT location_id from SuggestLocations

export type Trip = {
  pickupQuery: Field<string>; // e.g. "Venice Airport"
  pickupDate: Field<string>; // YYYY-MM-DD
  pickupTime: Field<string>; // HH:MM (landing + buffer)
  returnQuery: Field<string>;
  returnDate: Field<string>;
  returnTime: Field<string>;
  adults: Field<number>;
  children: Field<{ age: number }[]>;
  bags: Field<number>;
  destination: Field<string>;
  flightNumber?: Field<string>;
  pickupBranch?: Branch; // chosen for pickupQuery; dropped when the customer changes the place
  returnBranch?: Branch;
  hints: string[]; // free-form facts the AI found (e.g. "mountain roads in December")
};

export type Driver = {
  first_name: string;
  last_name: string;
  email: string;
  phone_number: string;
  date_of_birth: string;
  street: string;
  city: string;
  zip_code: string;
  country_code: string;
};

export type Offer = {
  offer_id: string;
  offer_matrix_id: string;
  group_type: string;
  title: string;
  subtitle: string;
  transmission_type: string;
  passengers_count: number;
  bags_count: number;
  price_total: { display_amount: { currency_code: string; value: number } };
  price_per_day: { display_amount: { currency_code: string; value: number } };
  is_electric: boolean;
  image?: string;
};

export type AddOn = {
  charge_code: string;
  title: string;
  price_label: string;
  max_quantity: number;
  is_protection: boolean;
};

/** source: "needed" = the customer asked for it or the trip requires it (a seat per child, a border crossing),
 *  "suggested" = optional, we think it makes this particular trip better. */
export type AddOnChoice = { charge_code: string; quantity: number; reason: string; title?: string; price_label?: string; source?: "needed" | "suggested" };

/** One step the customer can read: what we did (summary) and what came back (detail).
 *  kind: "sixt" = a SIXT MCP call, "ai" = a decision by the language model, "rule" = a decision by our own rules. */
export type TraceStep = {
  tool: string; summary: string; detail?: string; ms: number; ok: boolean; kind?: "sixt" | "ai" | "rule";
  /** The general step this belongs to ("Finding the right car"); the UI shows one row per group. */
  group?: string;
  /** Its detail is part of the group's one-line result. */
  key?: boolean;
};

export type Term = { consent_id: string; text: string; required: boolean; type: string; confirmation: string };

export type PreparedBooking = {
  bookingId: string;
  offer: Offer;
  offers: Offer[];
  addOns: AddOnChoice[];
  protection: { id: string; name: string; reason: string };
  mileage?: { title: string; reason: string };
  packages: ProtectionOption[];
  available: AddOn[];
  days: number;
  extraDay?: ExtraDay;
  summary: {
    total_price: string;
    pickup_at: string;
    return_at: string;
    pickup_location: string;
    return_location: string;
    payment_plan: string;
    terms: Term[];
    price_breakdown?: PriceGroup[];
    vehicle: { title: string; sub_title: string; image?: string };
  };
  trace: TraceStep[];
  mocked?: boolean; // presentation mode: built from demo cars because SIXT had none
};

export type LotCar = {
  spot: string;
  title: string;
  color: string;
  passengers: number;
  bags: number;
  transmission: string;
  image?: string;
  fits: boolean;
  sameClass: boolean;
  extraPerDay: number; // EUR, 0 if same class or free upgrade
  tag?: string;
  why?: string;
  fuel: number;
  body: Body;
  booked?: boolean;
};

export type Body = "compact" | "sedan" | "wagon" | "suv" | "van";

export type ProtectionOption = { id: string; name: string; price_label: string; deductible_text?: string; features?: string[]; stars?: number };

export type ExtraDay = { days: number; newReturnDate: string; extraTotal: number; estimated?: boolean };
export type PrepareOptions = { demoVW?: boolean; mock?: boolean; offerId?: string; packageId?: string; protectionReason?: string; addOns?: AddOnChoice[]; search?: import("./offers-request").Choices };

export type PriceGroup = { type: string; title: string; lines: { description: string; amount: number; currency: string }[] };
