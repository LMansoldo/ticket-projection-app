import type { AppState, Snapshot } from '$lib/types'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join } from 'node:path'

const DATA_DIR = join(process.cwd(), 'data')
const STATE_FILE = join(DATA_DIR, 'state.json')
const SNAPSHOTS_DIR = join(DATA_DIR, 'snapshots')

async function ensureDir(dir: string): Promise<void> {
  if (!existsSync(dir)) {
    await mkdir(dir, { recursive: true })
  }
}

export async function readState(): Promise<AppState | null> {
  try {
    const raw = await readFile(STATE_FILE, 'utf-8')
    return JSON.parse(raw) as AppState
  } catch {
    return null
  }
}

export async function writeState(state: AppState): Promise<void> {
  await ensureDir(DATA_DIR)
  await writeFile(STATE_FILE, JSON.stringify(state, null, 2), 'utf-8')
}

export async function readSnapshots(): Promise<string[]> {
  await ensureDir(SNAPSHOTS_DIR)
  const { readdir } = await import('node:fs/promises')
  const files = await readdir(SNAPSHOTS_DIR)
  return files
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace('.json', ''))
    .sort()
}

export async function readSnapshot(date: string): Promise<Snapshot | null> {
  try {
    const raw = await readFile(join(SNAPSHOTS_DIR, `${date}.json`), 'utf-8')
    return JSON.parse(raw) as Snapshot
  } catch {
    return null
  }
}

export async function writeSnapshot(snapshot: Snapshot): Promise<void> {
  await ensureDir(SNAPSHOTS_DIR)
  await writeFile(
    join(SNAPSHOTS_DIR, `${snapshot.date}.json`),
    JSON.stringify(snapshot, null, 2),
    'utf-8'
  )
}
