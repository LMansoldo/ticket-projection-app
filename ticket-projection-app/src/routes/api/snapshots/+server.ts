import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { readSnapshots, readState, writeSnapshot } from '$lib/server/persistence'
import { createDefaultState } from '$lib/types'
import { calcMult, buildProj } from '$lib/math/projection'
import { parseISO, diffDays, sum } from '$lib/math/dates'

export const GET: RequestHandler = async () => {
  const list = await readSnapshots()
  return json(list)
}

export const POST: RequestHandler = async () => {
  const state = await readState() ?? createDefaultState()
  const evDate = parseISO(state.eventDate)
  const today = new Date()
  const totalIns = sum(state.entries.map((e) => e.q))
  const totalAtual = state.totalBase + totalIns
  const mult = calcMult(state)
  const anchorDate = parseISO(state.histLastISO)
  const anchorY = state.totalBase
  const pO = buildProj(anchorDate, anchorY, mult * 1.2, evDate, state)
  const pM = buildProj(anchorDate, anchorY, mult, evDate, state)
  const pP = buildProj(anchorDate, anchorY, mult * 0.8, evDate, state)
  const dateStr = today.toISOString().slice(0, 10)
  const snapshot = {
    date: dateStr,
    totalAtual,
    multiplicador: mult,
    projOtim: Math.round(pO[state.eventDate] ?? 0),
    projMod: Math.round(pM[state.eventDate] ?? 0),
    projPess: Math.round(pP[state.eventDate] ?? 0),
    diasRestantes: diffDays(today, evDate),
  }
  await writeSnapshot(snapshot)
  return json(snapshot)
}
