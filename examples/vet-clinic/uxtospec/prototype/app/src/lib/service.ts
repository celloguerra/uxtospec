// Service layer: screens ask for data here, never from a file directly.
// Same signatures a real service would have; the answers are simulated.

export class ServiceError extends Error {
  constructor(message: string, readonly code: string = 'error') {
    super(message)
  }
}

/**
 * Simulates a call: a short delay so loading states show up.
 * Scenario "loading" never answers; scenario "error" always fails.
 */
export function simulate<T>(answer: () => T, opts: { scenario?: string; slow?: boolean } = {}): Promise<T> {
  if (opts.scenario === 'loading') return new Promise(() => {})
  const delay = opts.slow ? 1500 : 250
  return new Promise((resolve, reject) =>
    setTimeout(() => {
      if (opts.scenario === 'error') reject(new ServiceError('The service did not answer.'))
      else {
        try {
          resolve(answer())
        } catch (e) {
          reject(e)
        }
      }
    }, delay),
  )
}
