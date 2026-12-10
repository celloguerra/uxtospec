import type { Slice } from '@/lib/slice'
import { frontDeskSchedule } from './front-desk-schedule'
import { ownerConfirmation } from './owner-confirmation'

// One entry per slice. Each slice lives in its own folder: src/slices/<slice>/.
// Add the new slice's import here.
export const slices: Slice[] = [ownerConfirmation, frontDeskSchedule]
