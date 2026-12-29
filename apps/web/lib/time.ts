const TIME_ZONE = "Africa/Lagos";

const day = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE });
export const lagosDay = (date = new Date()) => day.format(date);

export function lagosDayRange(date: string = lagosDay()) {
  const start = new Date(`${date}T00:00:00+01:00`);
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}
