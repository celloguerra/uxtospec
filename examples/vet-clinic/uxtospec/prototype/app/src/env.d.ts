/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Route the published file opens on, set by `uxtospec publish` (e.g. /orders). */
  readonly VITE_ENTRY?: string
}
