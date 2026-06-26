<script lang="ts">
  import { appState } from '$lib/stores/state'
  import type { AppState } from '$lib/types'

  let dateVal = $state('')
  let qtyVal = $state('')
  let error = $state('')
  let loading = $state(false)

  async function handleSubmit() {
    error = ''
    if (!dateVal) { error = 'Selecione uma data'; return }
    if (!qtyVal || Number(qtyVal) <= 0) { error = 'Informe uma quantidade válida'; return }

    loading = true
    try {
      const res = await fetch('/api/entries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateVal, q: Number(qtyVal) }),
      })
      if (res.status === 409) {
        error = 'Já existe um lançamento para esta data'
        return
      }
      if (!res.ok) {
        error = 'Erro ao adicionar lançamento'
        return
      }
      const updatedState: AppState = await res.json()
      appState.set(updatedState)
      dateVal = ''
      qtyVal = ''
    } catch {
      error = 'Erro de conexão'
    } finally {
      loading = false
    }
  }
</script>

<form class="entry-form" onsubmit={(e) => { e.preventDefault(); handleSubmit() }}>
  <div class="form-row">
    <div class="field">
      <label for="entry-date" class="label">Data</label>
      <input
        id="entry-date"
        type="date"
        bind:value={dateVal}
        class="input"
        disabled={loading}
      />
    </div>
    <div class="field">
      <label for="entry-qty" class="label">Ingressos</label>
      <input
        id="entry-qty"
        type="number"
        min="1"
        step="1"
        placeholder="0"
        bind:value={qtyVal}
        class="input"
        disabled={loading}
      />
    </div>
    <button type="submit" class="btn" disabled={loading}>
      {loading ? 'Salvando…' : 'Adicionar'}
    </button>
  </div>
  {#if error}
    <p class="error">{error}</p>
  {/if}
</form>

<style>
  .entry-form {
    background: var(--color-black-2);
    border-radius: var(--radius-md);
    padding: 2rem;
    box-shadow: var(--shadow-sm);
  }
  .form-row {
    display: flex;
    gap: 1.2rem;
    align-items: flex-end;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    flex: 1;
  }
  .label {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    color: var(--color-gray);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }
  .input {
    font-family: var(--font-mono);
    font-size: 1.4rem;
    padding: 0.8rem 1.2rem;
    background: var(--color-black-3);
    border: 1px solid transparent;
    border-radius: var(--radius-sm);
    color: var(--color-white);
    outline: none;
    transition: border-color var(--transition-fast);
  }
  .input:focus {
    border-color: var(--color-pink);
  }
  .input::placeholder {
    color: var(--color-gray);
  }
  .btn {
    font-family: var(--font-ui);
    font-size: 1.4rem;
    font-weight: 600;
    padding: 0.8rem 2.4rem;
    background: var(--color-pink);
    color: var(--color-white);
    border: none;
    border-radius: var(--radius-sm);
    cursor: pointer;
    transition: background var(--transition-fast);
    white-space: nowrap;
    height: 3.8rem;
  }
  .btn:hover:not(:disabled) {
    background: var(--color-pink-light);
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  .error {
    font-family: var(--font-ui);
    font-size: 1.2rem;
    color: var(--color-error);
    margin-top: 1rem;
  }
</style>
