import { useSession } from '@/lib/session'
import type { Context } from './service'

export function useContext(): Context {
  const s = useSession()
  return { scenario: s.scenario(), session: s.session(), slow: s.slow(), reset: s.reset() }
}
