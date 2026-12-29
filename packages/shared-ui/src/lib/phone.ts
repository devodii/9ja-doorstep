import { type CountryCode, parsePhoneNumberFromString } from "libphonenumber-js";

export const DEFAULT_COUNTRY: CountryCode = "NG";

export const parsePhone = (raw: string, country: CountryCode = DEFAULT_COUNTRY) =>
  parsePhoneNumberFromString(raw, country);

export function toE164(raw: string) {
  const parsed = parsePhone(raw);

  return parsed?.isValid() ? parsed.number : null;
}
