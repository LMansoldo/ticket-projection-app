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
