const TIME_ZONE = "Africa/Lagos";

const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
const clock = new Intl.DateTimeFormat("en-NG", { timeZone: TIME_ZONE, hour: "2-digit", minute: "2-digit" });
const stamp = new Intl.DateTimeFormat("en-NG", {
  timeZone: TIME_ZONE,
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

export const lagosDay = (date = new Date()) => day.format(date);

export function lagosDayRange(date: string = lagosDay()) {
  const start = new Date(`${date}T00:00:00+01:00`);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export const formatTime = (date: Date) => clock.format(date);
export const formatDateTime = (date: Date) => (lagosDay(date) === lagosDay() ? clock.format(date) : stamp.format(date));

export function formatAge(date: Date) {
  const minutes = Math.max(0, Math.round((Date.now() - date.getTime()) / 60000));
  if (minutes < 60) return `${minutes}m`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)}h`;
  return `${Math.floor(minutes / 1440)}d`;
}
