import type { RouteRecordRaw } from 'vue-router'

/** A named state the moderator can switch to, matching a state or exception of the slice's flows (user flow or process map). */
export interface Scenario {
  id: string // English, kebab-case: it is a contract (?scenario=<id>)
  label: string // what the moderator reads
}

export interface Slice {
  slug: string // same as cycles/<cycle>/slices/<slug>.md
  title: string
  routes: RouteRecordRaw[]
  scenarios: Scenario[] // "default" first
}
