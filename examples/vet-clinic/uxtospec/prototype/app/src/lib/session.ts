import { useRoute } from 'vue-router'

// URL parameters, read from the hash query (#/slice?scenario=late&session=U-04):
//   scenario  named state of the slice (default: "default")
//   session   participant code; each one gets its own saved data
//   slow      1 = slow responses, to see loading states
//   reset     1 = back to the seed

export function useSession() {
  const route = useRoute()
  const q = (k: string) => (typeof route.query[k] === 'string' ? (route.query[k] as string) : '')
  return {
    scenario: () => q('scenario') || 'default',
    session: () => q('session') || 'demo',
    slow: () => q('slow') === '1',
    reset: () => q('reset') === '1',
  }
}

/** Data saved in the browser per slice, scenario and session, starting from the seed. */
export function sessionStore<T>(slice: string, scenario: string, session: string, seed: () => T, reset = false) {
  const key = `uxtospec:${slice}:${scenario}:${session}`
  if (reset) {
    localStorage.removeItem(key)
    // One-shot: drop reset=1 from the address, so a reload keeps the new data.
    history.replaceState(null, '', location.href.replace(/([?&])reset=1&?/, '$1').replace(/[?&]$/, ''))
  }
  const read = (): T => {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : seed()
  }
  return {
    read,
    write: (data: T) => localStorage.setItem(key, JSON.stringify(data)),
    clear: () => localStorage.removeItem(key),
  }
}
