<script lang="ts">
	let { data } = $props();
</script>

<pre>
  {#each data.inventions as invention}
		{invention.titre}
	{/each}
</pre>
