import type { Driver } from "./types";

// Mocked "SIXT ID": verified once (licence + ID scan, card on file). Made-up details, as SIXT asked.
export const SIXT_ID: Driver = {
  first_name: "Andrei",
  last_name: "Ionescu",
  email: "andrei.ionescu.demo@example.com",
  phone_number: "+49 151 23456789",
  date_of_birth: "1994-05-17",
  street: "Leopoldstraße 21",
  city: "München",
  zip_code: "80802",
  country_code: "DE",
};
