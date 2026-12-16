export function addLagosCalendarDays(date: string, amount: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + amount)).toISOString().slice(0, 10);
}

export function getLagosDayWindow(now = new Date(), offsetDays = 0) {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(now);
  const localDate = addLagosCalendarDays(today, offsetDays);
  const nextDate = addLagosCalendarDays(localDate, 1);
  return {
    localDate,
    startUtc: new Date(localDate + "T00:00:00+01:00"),
    endUtc: new Date(nextDate + "T00:00:00+01:00")
  };
}
