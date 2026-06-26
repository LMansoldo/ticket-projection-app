import type { AppState } from '$lib/types'
import { parseISO, toISO, addDays, diffDays, sum } from '$lib/math/dates'

const DIAS_VG_FASE = 45  // venda geral começa 45 dias antes do evento
const N_TEND = 20        // janela para calcular tendência

export function tendencia(state: AppState): number {
  const all = [...state.hist]
  ;[...state.entries]
    .sort((a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime())
    .forEach((e) => all.push(e.q))
  return sum(all.slice(-N_TEND)) / N_TEND
}

/** Retorna a média de venda geral nos primeiros X dias de VG do ano passado */
function mediaInicioVG(state: AppState, nDias = 10): number {
  return sum(state.apVG.slice(0, nDias)) / nDias
}

function buildApCum(state: AppState): Record<number, number> {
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
  return apCum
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

  // projeta os dias de pré-venda restantes com crescimento linear
  const mediaInicio = mediaInicioVG(state)
  let projRestante = 0
  for (let i = 1; i <= diasPVRest; i++) {
    const frac = i / (diasPVRest + 1)
    const taxa = media + (mediaInicio - media) * Math.min(frac, 1)
    projRestante += taxa
  }

  return (totalAtual + projRestante) / state.apPre
}

export function buildAPcurve(
  anchorDate: Date,
  anchorY: number,
  evDate: Date,
  state: AppState
): Record<string, number> {
  const apCum = buildApCum(state)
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
  const apCum = buildApCum(state)
  const media = tendencia(state)
  const mediaInicio = mediaInicioVG(state)
  const diasAnchorToEvent = diffDays(anchorDate, evDate)
  const res: Record<string, number> = { [toISO(anchorDate)]: anchorY }
  const totalDays = diasAnchorToEvent + state.apEv.length

  for (let n = 1; n <= totalDays; n++) {
    const d = addDays(anchorDate, n)
    const dbe = diffDays(d, evDate)
    if (apCum[dbe] !== undefined) {
      // período de venda geral / evento: incremental baseado no dia anterior
      const prevDbe = diffDays(addDays(anchorDate, n - 1), evDate)
      const prevAp = apCum[prevDbe] ?? (prevDbe > DIAS_VG_FASE ? 0 : apCum[DIAS_VG_FASE] ?? 0)
      const curAp = apCum[dbe]
      const prevDay = toISO(addDays(anchorDate, n - 1))
      const prevVal = res[prevDay] ?? anchorY
      res[toISO(d)] = prevVal + (curAp - prevAp) * mult
    } else {
      // pré-venda: projeta com crescimento linear até a VG
      const frac = n / (Math.max(1, diasAnchorToEvent - DIAS_VG_FASE))
      const taxaDia = media + (mediaInicio - media) * Math.min(frac, 1)
      const prevDay = toISO(addDays(anchorDate, n - 1))
      const prevVal = res[prevDay] ?? anchorY
      res[toISO(d)] = prevVal + taxaDia * mult
    }
  }
  return res
}
