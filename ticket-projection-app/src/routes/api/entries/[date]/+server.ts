import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { readState, writeState } from '$lib/server/persistence'
import { createDefaultState } from '$lib/types'

export const DELETE: RequestHandler = async ({ params }) => {
  const state = await readState() ?? createDefaultState()
  state.entries = state.entries.filter((e) => e.date !== params.date)
  state.updatedAt = new Date().toISOString()
  await writeState(state)
  return json(state)
}
