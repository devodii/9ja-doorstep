import { TZDate } from "@date-fns/tz";
import { addDays, format, startOfDay } from "date-fns";

export const lagos = (at: Date | string = new Date()) => new TZDate(new Date(at).getTime(), "Africa/Lagos");

export function lagosDayRange(day?: string) {
  const start = startOfDay(lagos(day));

  return { start, end: addDays(start, 1) };
}

export const formatMoment = (at: Date) => format(lagos(at), "d MMM, h:mm a");
