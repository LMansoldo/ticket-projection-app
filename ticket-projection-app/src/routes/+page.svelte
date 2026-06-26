<script lang="ts">
  import { onMount } from 'svelte'
  import { appState } from '$lib/stores/state'
  import type { PageData } from './$types'
  import KpiBar from '$lib/components/KpiBar.svelte'
  import { ProjectionChart } from '$lib/components/ProjectionChart'
  import { EntryForm } from '$lib/components/EntryForm'
  import { EntryList } from '$lib/components/EntryList'
  import { SnapshotTimeline } from '$lib/components/SnapshotTimeline'

  let { data } = $props<{ data: PageData }>()

  onMount(() => {
    if (data.state) {
      appState.set(data.state)
    }
  })
</script>

<div class="dashboard">
  <header class="header">
    <h1 class="title">Projeção de Ingressos</h1>
  </header>

  <section class="section">
    <KpiBar />
  </section>

  <section class="section">
    <ProjectionChart />
  </section>

  <section class="section side-by-side">
    <EntryForm />
    <EntryList />
  </section>

  <section class="section">
    <SnapshotTimeline />
  </section>
</div>

<style>
  .dashboard {
    max-width: 1200px;
    margin: 0 auto;
    padding: 3.2rem 2rem;
    display: flex;
    flex-direction: column;
    gap: 2.4rem;
  }
  .header {
    text-align: center;
  }
  .title {
    font-family: var(--font-ui);
    font-size: 2.8rem;
    font-weight: 700;
    color: var(--color-black);
    letter-spacing: -0.02em;
  }
  .section {
    width: 100%;
  }
  .side-by-side {
    display: grid;
    grid-template-columns: 3fr 2fr;
    gap: 2.4rem;
  }
</style>
