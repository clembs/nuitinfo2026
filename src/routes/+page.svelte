<script lang="ts">
  import { resolve } from '$app/paths';
  import ListeInventions from '#lib/components/ListeInventions.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Toutes les inventions</title>
</svelte:head>

<h1>Toutes les inventions</h1>

{#each data.groupes as { annee, inventions } (annee)}
  <section aria-labelledby="annee-{annee}">
    <h2 id="annee-{annee}">
      <a href={resolve('/[annee=annee]', { annee })}><time>{annee}</time></a>
    </h2>
    <ListeInventions {inventions} baliseTitre="h3" afficherAnnee={false} />
  </section>
{:else}
  <p class="vide">Aucune invention pour le moment.</p>
{/each}

<style lang="scss">
  h1 {
    margin-block-end: 2rem;
  }

  section + section {
    margin-block-start: 3rem;
  }

  h2 {
    margin-block-end: 1rem;
    padding-block-end: 0.5rem;
    border-block-end: 1px solid var(--color-100);
    font-variant-numeric: tabular-nums;

    a {
      color: var(--color-850);

      &:hover {
        color: var(--color-500);
      }

      &:focus-visible {
        border-radius: 0.125rem;
        outline: 2px solid var(--color-500);
        outline-offset: 2px;
      }
    }
  }

  .vide {
    color: var(--color-600);
  }
</style>
