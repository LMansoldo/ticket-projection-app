import { writable, derived } from 'svelte/store'
import type { AppState } from '$lib/types'
import { calcMult, buildProj, buildAPcurve } from '$lib/math/projection'
import { parseISO } from '$lib/math/dates'

export const appState = writable<AppState | null>(null)

export const mult = derived(appState, ($state) => {
  if (!$state) return 0
  return calcMult($state)
})

export const projections = derived([appState, mult], ([$state, $mult]) => {
  if (!$state) return { otimista: {}, moderada: {}, pessimista: {}, apCurve: {} }
  const evDate = parseISO($state.eventDate)
  let anchorDate = parseISO($state.histLastISO)
  let anchorY = $state.totalBase
  if ($state.entries.length) {
    const sorted = [...$state.entries].sort(
      (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
    )
    const last = parseISO(sorted[sorted.length - 1].date)
    if (last > anchorDate) anchorDate = last
    let acc = $state.totalBase
    sorted.forEach((e) => (acc += e.q))
    anchorY = acc
  }
  return {
    otimista: buildProj(anchorDate, anchorY, $mult * 1.2, evDate, $state),
    moderada: buildProj(anchorDate, anchorY, $mult, evDate, $state),
    pessimista: buildProj(anchorDate, anchorY, $mult * 0.8, evDate, $state),
    apCurve: buildAPcurve(anchorDate, anchorY, evDate, $state),
  }
})
