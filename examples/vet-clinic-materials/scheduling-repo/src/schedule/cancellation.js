const LIMIT_HOURS = 2

export function canCancel(appointment, now = new Date()) {
  const hours = (appointment.start - now) / 36e5
  return hours >= LIMIT_HOURS
}
