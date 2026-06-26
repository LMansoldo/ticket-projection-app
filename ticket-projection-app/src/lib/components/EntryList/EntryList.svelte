<script lang="ts">
  import { appState } from '$lib/stores/state'
  import { fmtLong, parseISO } from '$lib/math/dates'
  import type { AppState } from '$lib/types'

  let deleting = $state<string | null>(null)
  let error = $state('')

  async function handleDelete(date: string) {
    error = ''
    deleting = date
    try {
      const res = await fetch(`/api/entries/${date}`, { method: 'DELETE' })
      if (!res.ok) {
        error = 'Erro ao excluir lançamento'
        return
      }
      const updatedState: AppState = await res.json()
      appState.set(updatedState)
    } catch {
      error = 'Erro de conexão'
    } finally {
      deleting = null
    }
  }

  let sortedEntries = $derived.by(() => {
    if (!$appState) return []
    return [...$appState.entries].sort((a, b) => {
      return parseISO(b.date).getTime() - parseISO(a.date).getTime()
    })
  })
</script>

<div class="entry-list">
  <h3 class="title">Lançamentos</h3>
  {#if sortedEntries.length === 0}
    <p class="empty">Nenhum lançamento</p>
  {:else}
    <div class="items">
      {#each sortedEntries as entry (entry.date)}
        <div class="item">
          <span class="date">{fmtLong(parseISO(entry.date))}</span>
          <span class="qty">{entry.q.toLocaleString('pt-BR')}</span>
          <button
            class="delete-btn"
            onclick={() => handleDelete(entry.date)}
            disabled={deleting === entry.date}
          >
            {deleting === entry.date ? '…' : '✕'}
          </button>
        </div>
      {/each}
    </div>
  {/if}
  {#if error}
    <p class="error">{error}</p>
  {/if}
</div>

<style>
  .entry-list {
    background: var(--color-surface);
    border-radius: var(--radius-md);
    padding: 2rem;
    box-shadow: var(--shadow-sm);
  }
  .title {
    font-family: var(--font-ui);
    font-size: 1.4rem;
    font-weight: 600;
    color: var(--color-black);
    margin-bottom: 1.2rem;
  }
  .empty {
    font-family: var(--font-ui);
    font-size: 1.3rem;
    color: var(--color-gray);
    text-align: center;
    padding: 2rem 0;
  }
  .items {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-height: 320px;
    overflow-y: auto;
  }
  .item {
    display: flex;
    align-items: center;
    gap: 1.2rem;
    padding: 0.8rem 1.2rem;
    background: var(--color-surface-2);
    border-radius: var(--radius-sm);
    transition: background var(--transition-fast);
  }
  .item:hover {
    background: var(--color-bg-2);
  }
  .date {
    font-family: var(--font-mono);
    font-size: 1.3rem;
    color: var(--color-gray);
    flex: 1;
  }
  .qty {
    font-family: var(--font-mono);
    font-size: 1.4rem;
    font-weight: 500;
    color: var(--color-black);
  }
  .delete-btn {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    width: 2.4rem;
    height: 2.4rem;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
    border: 1px solid var(--color-gray);
    border-radius: var(--radius-sm);
    color: var(--color-gray);
    cursor: pointer;
    transition: all var(--transition-fast);
  }
  .delete-btn:hover:not(:disabled) {
    border-color: var(--color-error);
    color: var(--color-error);
  }
  .delete-btn:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .error {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    color: var(--color-error);
    margin-top: 1rem;
  }

</style>
