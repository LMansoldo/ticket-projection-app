import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'
import { readSnapshot } from '$lib/server/persistence'

export const GET: RequestHandler = async ({ params }) => {
  const snapshot = await readSnapshot(params.date)
  if (!snapshot) {
    return json({ error: 'Snapshot not found' }, { status: 404 })
  }
  return json(snapshot)
}
