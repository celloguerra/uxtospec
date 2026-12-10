import type { Slice } from '@/lib/slice'
import { ownerConfirmation } from './owner-confirmation'

// One entry per slice. Each slice lives in its own folder: src/slices/<slice>/.
// Add the new slice's import here.
export const slices: Slice[] = [ownerConfirmation]
