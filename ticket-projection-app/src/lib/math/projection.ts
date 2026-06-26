import type { AppState } from '$lib/types'
import { parseISO, toISO, addDays, diffDays, sum } from '$lib/math/dates'

const DIAS_VG_FASE = 45
const N_TEND = 20

export function tendencia(state: AppState): number {
  const all = [...state.hist]
  ;[...state.entries]
    .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime())
    .forEach((e) => all.push(e.q))
  return sum(all.slice(-N_TEND)) / N_TEND
}

export function calcMult(state: AppState): number {
  const media = tendencia(state)
  const totalIns = sum(state.entries.map((e) => e.q))
  const totalAtual = state.totalBase + totalIns
  const evDate = parseISO(state.eventDate)
  let anchorDate = parseISO(state.histLastISO)
  if (state.entries.length) {
    const sorted = [...state.entries].sort(
      (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
    )
    const last = parseISO(sorted[sorted.length - 1].date)
    if (last > anchorDate) anchorDate = last
  }
  const diasToEvent = diffDays(anchorDate, evDate)
  const diasPVRest = Math.max(0, diasToEvent - DIAS_VG_FASE)
  return (totalAtual + media * diasPVRest) / state.apPre
}

export function buildAPcurve(
  anchorDate: Date,
  anchorY: number,
  evDate: Date,
  state: AppState
): Record<string, number> {
  const result: Record<string, number> = {}
  let acc = state.apPre
  for (let i = 0; i < state.apVG.length; i++) {
    acc += state.apVG[i]
    const dbe = state.apVG.length - i
    result[toISO(addDays(evDate, -dbe))] = acc
  }
  for (let i = 0; i < state.apEv.length; i++) {
    acc += state.apEv[i]
    result[toISO(addDays(evDate, i))] = acc
  }
  const firstAPiso = toISO(addDays(evDate, -state.apVG.length))
  const refISO = toISO(anchorDate) >= firstAPiso ? toISO(anchorDate) : firstAPiso
  const apRefVal = result[refISO] ?? state.apPre
  const offset = anchorY - apRefVal
  const aligned: Record<string, number> = {}
  for (const [iso, v] of Object.entries(result)) {
    aligned[iso] = v + offset
  }
  return aligned
}

export function buildProj(
  anchorDate: Date,
  anchorY: number,
  mult: number,
  evDate: Date,
  state: AppState
): Record<string, number> {
  const apCum: Record<number, number> = {}
  let acc = 0
  for (let i = 0; i < state.apVG.length; i++) {
    acc += state.apVG[i]
    apCum[state.apVG.length - i] = acc
  }
  for (let i = 0; i < state.apEv.length; i++) {
    acc += state.apEv[i]
    apCum[-i] = acc
  }
  const diasAnchorToEvent = diffDays(anchorDate, evDate)
  const apAtAnchor = diasAnchorToEvent > DIAS_VG_FASE ? 0 : apCum[diasAnchorToEvent] ?? 0
  const res: Record<string, number> = { [toISO(anchorDate)]: anchorY }
  const totalDays = diasAnchorToEvent + state.apEv.length
  for (let n = 1; n <= totalDays; n++) {
    const d = addDays(anchorDate, n)
    const dbe = diffDays(d, evDate)
    if (apCum[dbe] === undefined) continue
    res[toISO(d)] = anchorY + (apCum[dbe] - apAtAnchor) * mult
  }
  return res
}
