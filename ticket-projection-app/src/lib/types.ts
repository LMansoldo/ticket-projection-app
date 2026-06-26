export interface Entry {
  date: string   // YYYY-MM-DD
  q: number      // tickets sold that day
}

export interface AppState {
  eventDate: string       // ISO 8601
  hist: number[]          // 77 daily pre-sale values
  histStartISO: string    // ISO 8601, first day of hist
  histLastISO: string     // ISO 8601, last day of hist
  totalBase: number       // cumulative total up to histLastISO
  apPre: number           // last year pre-sale total (scalar)
  apVG: number[]          // last year general sales (44 values)
  apEv: number[]          // last year event sales (3 values)
  entries: Entry[]
  updatedAt?: string      // ISO 8601 timestamp
}

export interface Snapshot {
  date: string
  totalAtual: number
  multiplicador: number
  projOtim: number
  projMod: number
  projPess: number
  diasRestantes: number
}

export const HIST_DEFAULT = [223,777,193,74,73,28,35,46,33,30,20,35,26,15,24,21,18,15,26,17,8,11,26,7,28,15,28,16,16,13,24,22,36,31,14,17,48,74,130,33,38,18,11,9,33,25,25,27,24,29,18,37,25,17,26,37,33,48,34,98,39,31,42,30,38,25,29,17,29,43,26,19,37,19,17,17,22]
export const HIST_START_ISO = '2026-04-06'
export const HIST_LAST_ISO = '2026-06-21'
export const TOTAL_BASE_DEFAULT = 3418
export const AP_VG_DEFAULT = [60,109,117,134,205,139,97,170,117,86,120,135,156,94,81,92,126,100,109,90,81,70,98,81,105,122,180,236,223,238,203,346,411,418,328,268,269,250,272,404,413,531,586,934]
export const AP_EV_DEFAULT = [2226, 232, 111]
export const AP_PRE_DEFAULT = 3975
export const EVENT_ISO_DEFAULT = '2026-10-17'

export function createDefaultState(): AppState {
  return {
    eventDate: EVENT_ISO_DEFAULT,
    hist: [...HIST_DEFAULT],
    histStartISO: HIST_START_ISO,
    histLastISO: HIST_LAST_ISO,
    totalBase: TOTAL_BASE_DEFAULT,
    apPre: AP_PRE_DEFAULT,
    apVG: [...AP_VG_DEFAULT],
    apEv: [...AP_EV_DEFAULT],
    entries: [],
  }
}
