import { createRouter, createWebHashHistory, type RouteRecordRaw } from 'vue-router'
import { slices } from './slices'
import SliceIndex from './views/SliceIndex.vue'

// Hash mode: the published prototype is a single file opened from disk.
const entry = import.meta.env.VITE_ENTRY

const routes: RouteRecordRaw[] = [
  entry ? { path: '/', redirect: entry } : { path: '/', component: SliceIndex },
  ...slices.flatMap((s) => s.routes),
]

export const router = createRouter({ history: createWebHashHistory(), routes })
