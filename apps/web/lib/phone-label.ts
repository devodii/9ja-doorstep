import { parsePhoneNumberFromString } from "libphonenumber-js";

export const phoneLabel = (phone: string) => parsePhoneNumberFromString(phone)?.formatNational() ?? phone;
