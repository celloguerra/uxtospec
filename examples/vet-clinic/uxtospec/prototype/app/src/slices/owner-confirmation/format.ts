// Formatting in the project's language (en).
const LOCALE = 'en-US'

export const dateTime = (iso: string) =>
  new Intl.DateTimeFormat(LOCALE, { weekday: 'long', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

export const shortDateTime = (iso: string) =>
  new Intl.DateTimeFormat(LOCALE, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))

export const money = (value: number, currency: string) => new Intl.NumberFormat(LOCALE, { style: 'currency', currency }).format(value)
