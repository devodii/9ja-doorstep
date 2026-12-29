const TIME_ZONE = "Africa/Lagos";

const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const clock = new Intl.DateTimeFormat("en-NG", { timeZone: TIME_ZONE, hour: "numeric", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-NG", { timeZone: TIME_ZONE, day: "numeric", month: "short" });

export const lagosDay = (date = new Date()) => day.format(date);

export function lagosDayRange(date: string = lagosDay()) {
  const start = new Date(`${date}T00:00:00+01:00`);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export const formatDue = (at: Date) =>
  lagosDay(at) === lagosDay() ? clock.format(at) : `${date.format(at)}, ${clock.format(at)}`;

export function formatAge(at: Date) {
  const minutes = Math.max(0, Math.round((Date.now() - at.getTime()) / 60000));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;

  return `${Math.floor(minutes / 1440)}d`;
}

export const formatMoment = (at: Date) => `${date.format(at)}, ${clock.format(at)}`;

export const toInputValue = (at: Date | null) =>
  at ? new Date(at.getTime() - at.getTimezoneOffset() * 60000).toISOString().slice(0, 16) : null;

export function lagosSeason() {
  const [, month, day] = lagosDay().split("-");

  return month === "12" || (month === "01" && Number(day) <= 6) ? "christmas" : undefined;
}
