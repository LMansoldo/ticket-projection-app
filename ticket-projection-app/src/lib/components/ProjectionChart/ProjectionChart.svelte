<script lang="ts">
  import { onMount } from 'svelte'
  import { Chart, LineController, LineElement, PointElement, LinearScale, CategoryScale, Title, Tooltip, Legend, Filler } from 'chart.js'
  import { appState, projections } from '$lib/stores/state'
  import { fmtLong, parseISO, addDays } from '$lib/math/dates'
  import type { AppState } from '$lib/types'

  Chart.register(LineController, LineElement, PointElement, LinearScale, CategoryScale, Title, Tooltip, Legend, Filler)

  let canvas: HTMLCanvasElement
  let chart: Chart | null = null

  function cssVar(name: string): string {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  }

  function buildLabels(s: AppState): string[] {
    const labels: string[] = []
    let d = parseISO(s.histStartISO)
    const end = addDays(parseISO(s.eventDate), 3)
    while (d <= end) {
      labels.push(fmtLong(d))
      d = addDays(d, 1)
    }
    return labels
  }

  function buildRealData(s: AppState, labels: string[], histStart: Date): (number | null)[] {
    // Acumula hist (pré-venda 2026) + entries
    const data: (number | null)[] = new Array(labels.length).fill(null)
    const histEndIdx = Math.round((parseISO(s.histLastISO).getTime() - histStart.getTime()) / 86400000)
    let lastRealIdx = -1

    // Acumula hist
    let acc = 0
    for (let i = 0; i < s.hist.length && i <= histEndIdx && i < labels.length; i++) {
      acc += s.hist[i]
      data[i] = acc
      lastRealIdx = i
    }

    // Acumula entries sobre o hist
    const sorted = [...s.entries].sort(
      (a, b) => parseISO(a.date).getTime() - parseISO(b.date).getTime()
    )
    for (const entry of sorted) {
      const entryDate = parseISO(entry.date)
      const idx = Math.round((entryDate.getTime() - histStart.getTime()) / 86400000)
      if (idx >= 0 && idx < labels.length) {
        acc += entry.q
        data[idx] = acc
        if (idx > lastRealIdx) lastRealIdx = idx
      }
    }

    // Forward-fill gaps entre hist e entries, mas para no último dado real
    let lastVal: number | null = null
    for (let i = 0; i <= lastRealIdx && i < data.length; i++) {
      if (data[i] !== null) lastVal = data[i]
      else if (lastVal !== null) data[i] = lastVal
    }
    return data
  }

  function mapProj(data: Record<string, number>, labels: string[], histStart: Date): (number | null)[] {
    const result: (number | null)[] = new Array(labels.length).fill(null)
    for (const [iso, val] of Object.entries(data)) {
      const d = parseISO(iso)
      const idx = Math.round((d.getTime() - histStart.getTime()) / 86400000)
      if (idx >= 0 && idx < labels.length) {
        result[idx] = val
      }
    }
    return result
  }

  interface ProjectionData {
    otimista: Record<string, number>
    moderada: Record<string, number>
    pessimista: Record<string, number>
    apCurve: Record<string, number>
  }

  $effect(() => {
    const s: AppState | null = $appState
    const proj: ProjectionData = $projections
    if (!s || !canvas) return

    const labels = buildLabels(s)
    const histStart = parseISO(s.histStartISO)
    const realData = buildRealData(s, labels, histStart)
    const apData = mapProj(proj.apCurve, labels, histStart)
    const otimData = mapProj(proj.otimista, labels, histStart)
    const modData = mapProj(proj.moderada, labels, histStart)
    const pessData = mapProj(proj.pessimista, labels, histStart)

    if (chart) chart.destroy()

    chart = new Chart(canvas, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Dados',
            data: realData,
            borderColor: cssVar('--color-chart-dados'),
            backgroundColor: cssVar('--color-chart-dados'),
            pointRadius: 3,
            borderWidth: 2,
          },
          {
            label: 'Ano Passado',
            data: apData,
            borderColor: cssVar('--color-chart-ap'),
            backgroundColor: cssVar('--color-chart-ap'),
            borderDash: [6, 3],
            pointRadius: 0,
            borderWidth: 2,
          },
          {
            label: 'Otimista',
            data: otimData,
            borderColor: cssVar('--color-chart-otim'),
            backgroundColor: cssVar('--color-chart-otim'),
            pointRadius: 0,
            borderWidth: 2,
            borderDash: [4, 2],
          },
          {
            label: 'Moderada',
            data: modData,
            borderColor: cssVar('--color-chart-mod'),
            backgroundColor: cssVar('--color-chart-mod'),
            pointRadius: 0,
            borderWidth: 2,
          },
          {
            label: 'Pessimista',
            data: pessData,
            borderColor: cssVar('--color-chart-pess'),
            backgroundColor: cssVar('--color-chart-pess'),
            pointRadius: 0,
            borderWidth: 2,
            borderDash: [4, 2],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'index',
          intersect: false,
        },
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: cssVar('--color-gray'), font: { family: cssVar('--font-mono'), size: 11 } },
          },
          tooltip: {
            backgroundColor: cssVar('--color-surface'),
            titleFont: { family: cssVar('--font-mono'), size: 12 },
            bodyFont: { family: cssVar('--font-mono'), size: 12 },
            padding: 12,
            cornerRadius: 8,
          },
        },
        scales: {
          x: {
            ticks: {
              color: cssVar('--color-gray'),
              font: { family: cssVar('--font-mono'), size: 10 },
              maxTicksLimit: 15,
            },
            grid: { color: cssVar('--color-bg-3') },
          },
          y: {
            ticks: {
              color: cssVar('--color-gray'),
              font: { family: cssVar('--font-mono'), size: 10 },
              callback: (v: unknown) => Number(v).toLocaleString('pt-BR'),
            },
            grid: { color: cssVar('--color-bg-3') },
          },
        },
      },
    })

    return () => {
      if (chart) chart.destroy()
    }
  })
</script>

<div class="chart-wrapper">
  <canvas bind:this={canvas}></canvas>
</div>

<style>
  .chart-wrapper {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: 2rem;
    box-shadow: var(--shadow-sm);
    height: 400px;
  }
</style>
