import { parsePhoneNumberFromString } from "libphonenumber-js";
import { z } from "zod";

export const phone = z.string().transform((value, ctx) => {
  const parsed = parsePhoneNumberFromString(value, "NG");
  if (parsed?.isValid()) return parsed.number as string;
  ctx.addIssue({ code: "custom", message: "Enter a valid phone number" });
  return z.NEVER;
});

export const email = z.email("Enter a valid email").trim().toLowerCase();
export const secret = z.string();
export const moment = z.coerce.date();
export const count = z.coerce.number().int();
export const slug = z
  .string()
  .trim()
  .transform((value) => value.toLowerCase().replace(/[\s_]+/g, "_"));
export const url = z.url({ protocol: /^https?$/, message: "Enter a full web address" }).trim();
