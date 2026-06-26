<script lang="ts">
  let count = $state(0)
</script>

<h1>Ticket Projection</h1>

<button onclick={() => count++}>
  clicks: {count}
</button>
