import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { readState, writeState } from '$lib/server/persistence'
import { createDefaultState } from '$lib/types'

export const GET: RequestHandler = async () => {
  const state = await readState() ?? createDefaultState()
  return json(state)
}

export const PUT: RequestHandler = async ({ request }) => {
  const state = await request.json()
  await writeState(state)
  return json({ ok: true })
}
