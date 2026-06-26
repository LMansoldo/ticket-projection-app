<script lang="ts">
  import { appState, mult, projections } from '$lib/stores/state'

  let totalAtual = $derived.by(() => {
    const s = $appState
    if (!s) return 0
    return s.totalBase + s.entries.reduce((acc, e) => acc + e.q, 0)
  })
</script>

<div class="kpi-bar">
  <div class="kpi-card">
    <span class="kpi-label">Total Atual</span>
    <span class="kpi-value">{totalAtual.toLocaleString('pt-BR')}</span>
  </div>
  <div class="kpi-card">
    <span class="kpi-label">Multiplicador</span>
    <span class="kpi-value">{$mult.toFixed(2)}</span>
  </div>
  <div class="kpi-card">
    <span class="kpi-label">Projeção Otimista</span>
    <span class="kpi-value">
      {Object.values($projections.otimista).slice(-1)[0]?.toLocaleString('pt-BR') ?? '-'}
    </span>
  </div>
  <div class="kpi-card">
    <span class="kpi-label">Projeção Moderada</span>
    <span class="kpi-value">
      {Object.values($projections.moderada).slice(-1)[0]?.toLocaleString('pt-BR') ?? '-'}
    </span>
  </div>
</div>

<style>
  .kpi-bar {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 1.6rem;
  }
  .kpi-card {
    background: var(--color-black-2);
    border-radius: var(--radius-md);
    padding: 1.6rem 2rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    box-shadow: var(--shadow-sm);
  }
  .kpi-label {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    color: var(--color-gray);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .kpi-value {
    font-family: var(--font-mono);
    font-size: 2.4rem;
    font-weight: 500;
    color: var(--color-pink);
  }
</style>
