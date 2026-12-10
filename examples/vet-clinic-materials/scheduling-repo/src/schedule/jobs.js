// Nightly schedule job (runs every day at 11 pm).
import { db } from '../db.js'

export async function clearUnconfirmed(tomorrow) {
  // Tomorrow's appointments not confirmed by 11 pm are cancelled,
  // to free the slot for walk-ins.
  const pending = await db.appointments.find({ date: tomorrow, confirmed: false })
  for (const a of pending) {
    await db.appointments.update(a.id, { status: 'cancelled', reason: 'not_confirmed' })
  }
}
