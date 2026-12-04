<script lang="ts">
  import ListeInventions from '#lib/components/ListeInventions.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const thematique = $derived(data.thematique);
</script>

<svelte:head>
  <title>{thematique.libelle}</title>
</svelte:head>

<header>
  <p>Thématique</p>
  <h1>{thematique.libelle}</h1>
  <p>{thematique.description}</p>
</header>

<section aria-labelledby="titre-inventions">
  <h2 id="titre-inventions">Inventions</h2>
  <ListeInventions
    inventions={thematique.inventions}
    baliseTitre="h3"
    messageVide="Aucune invention dans cette thématique pour le moment."
  />
</section>

<style lang="scss">
  header {
    display: grid;
    gap: 0.5rem;
    max-inline-size: 48rem;
    margin-block-end: 2.5rem;

    p:first-child {
      color: var(--color-600);
      font-size: 0.875rem;
      font-weight: 500;
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }
  }

  h2 {
    margin-block-end: 1.5rem;
  }
</style>
