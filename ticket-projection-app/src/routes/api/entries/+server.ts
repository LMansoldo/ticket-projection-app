import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { readState, writeState } from '$lib/server/persistence'
import { createDefaultState } from '$lib/types'

export const POST: RequestHandler = async ({ request }) => {
  const state = await readState() ?? createDefaultState()
  const body = await request.json() as { date: string; q: number }
  if (state.entries.find((e) => e.date === body.date)) {
    return json({ error: 'Entry already exists' }, { status: 409 })
  }
  state.entries.push({ date: body.date, q: body.q })
  state.updatedAt = new Date().toISOString()
  await writeState(state)
  return json(state)
}
