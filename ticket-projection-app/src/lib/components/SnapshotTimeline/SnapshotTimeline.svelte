<script lang="ts">
  import { onMount } from 'svelte'
  import type { Snapshot } from '$lib/types'
  import { fmtLong, parseISO } from '$lib/math/dates'

  let dates = $state<string[]>([])
  let selected: Snapshot | null = $state(null)
  let loading = $state(false)
  let saving = $state(false)
  let loadErr = $state('')
  let saveErr = $state('')

  async function loadDates() {
    loadErr = ''
    try {
      const res = await fetch('/api/snapshots')
      if (!res.ok) { loadErr = 'Erro ao carregar snapshots'; return }
      dates = await res.json()
    } catch { loadErr = 'Erro de conexão' }
  }

  async function loadSnapshot(date: string) {
    loading = true
    loadErr = ''
    selected = null
    try {
      const res = await fetch(`/api/snapshots/${date}`)
      if (!res.ok) { loadErr = 'Erro ao carregar snapshot'; return }
      selected = await res.json()
    } catch { loadErr = 'Erro de conexão' }
    finally { loading = false }
  }

  async function saveSnapshot() {
    saving = true
    saveErr = ''
    try {
      const res = await fetch('/api/snapshots', { method: 'POST' })
      if (!res.ok) { saveErr = 'Erro ao salvar snapshot'; return }
      await loadDates()
    } catch { saveErr = 'Erro de conexão' }
    finally { saving = false }
  }

  onMount(loadDates)
</script>

<div class="snapshot-timeline">
  <div class="header">
    <h3 class="title">Snapshots</h3>
    <button class="save-btn" onclick={saveSnapshot} disabled={saving}>
      {saving ? 'Salvando\u2026' : 'Salvar Snapshot'}
    </button>
  </div>

  {#if saveErr}
    <p class="error">{saveErr}</p>
  {/if}

  {#if dates.length === 0}
    <p class="empty">Nenhum snapshot salvo</p>
  {:else}
    <div class="dates">
      {#each dates as date (date)}
        <button
          class="date-btn"
          class:active={selected?.date === date}
          onclick={() => loadSnapshot(date)}
          disabled={loading}
        >
          {fmtLong(parseISO(date))}
        </button>
      {/each}
    </div>
  {/if}

  {#if loadErr}
    <p class="error">{loadErr}</p>
  {/if}

  {#if loading}
    <p class="loading">Carregando\u2026</p>
  {/if}

  {#if selected}
    <div class="detail">
      <div class="detail-row">
        <span class="detail-label">Total</span>
        <span class="detail-value">{selected.totalAtual.toLocaleString('pt-BR')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Multiplicador</span>
        <span class="detail-value">{selected.multiplicador.toFixed(2)}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Dias Restantes</span>
        <span class="detail-value">{selected.diasRestantes}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Proj. Otimista</span>
        <span class="detail-value">{selected.projOtim.toLocaleString('pt-BR')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Proj. Moderada</span>
        <span class="detail-value">{selected.projMod.toLocaleString('pt-BR')}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Proj. Pessimista</span>
        <span class="detail-value">{selected.projPess.toLocaleString('pt-BR')}</span>
      </div>
    </div>
  {/if}
</div>

<style>
  .snapshot-timeline {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: 2rem;
    box-shadow: var(--shadow-sm);
  }
  .header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 1.2rem;
  }
  .title {
    font-family: var(--font-ui);
    font-size: 1.4rem;
    font-weight: 600;
    color: var(--color-black);
  }
  .save-btn {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    font-weight: 600;
    padding: 0.6rem 1.6rem;
    background: var(--color-pink);
    color: var(--color-white);
    border: none;
    border-radius: var(--radius-pill);
    cursor: pointer;
    transition: background var(--transition-fast);
  }
  .save-btn:hover:not(:disabled) {
    background: var(--color-pink-soft);
    color: var(--color-black);
  }
  .save-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .empty {
    font-family: var(--font-ui);
    font-size: 1.3rem;
    color: var(--color-gray);
    text-align: center;
    padding: 1.6rem 0;
  }
  .dates {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem;
  }
  .date-btn {
    font-family: var(--font-mono);
    font-size: 1.2rem;
    padding: 0.4rem 1rem;
    background: var(--color-surface-2);
    border: 1px solid var(--color-bg-3);
    border-radius: var(--radius-pill);
    color: var(--color-gray);
    cursor: pointer;
    transition: all var(--transition-fast);
  }
  .date-btn:hover:not(:disabled) {
    border-color: var(--color-pink);
    color: var(--color-pink);
  }
  .date-btn.active {
    background: var(--color-pink);
    color: var(--color-white);
  }
  .date-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .detail {
    margin-top: 1.6rem;
    background: var(--color-surface-2);
    border-radius: var(--radius-sm);
    padding: 1.2rem 1.6rem;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  .detail-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
  .detail-label {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    color: var(--color-gray);
  }
  .detail-value {
    font-family: var(--font-mono);
    font-size: 1.4rem;
    font-weight: 500;
    color: var(--color-black);
  }
  .error {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    color: var(--color-error);
    margin-top: 0.8rem;
  }
  .loading {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    color: var(--color-gray);
    margin-top: 0.8rem;
    text-align: center;
  }
</style>
