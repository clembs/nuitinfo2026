<script lang="ts">
  import ListeInventions from '#lib/components/ListeInventions.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Inventions de {data.annee}</title>
</svelte:head>

<h1>Inventions de <time>{data.annee}</time></h1>

<ListeInventions
  inventions={data.inventions}
  afficherAnnee={false}
  messageVide="Aucune invention n'est encore recensée pour cette année."
/>

<a href="/">Retour à la liste des inventions</a>

<style lang="scss">
  h1 {
    margin-block-end: 2rem;
  }
</style>
