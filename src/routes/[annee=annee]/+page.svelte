<script lang="ts">
  import ListeInventions from '#lib/components/ListeInventions.svelte';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
</script>

<svelte:head>
  <title>Inventions de {data.annee}</title>
  <script>
    window.PinguNiveaux = [
      {
        id: 'mon-niveau',
        crayons: { rouge: { traits: 3, longueur: 900 } }
      }
    ];
  </script>

  <script src="pingu-jeu.js" data-niveau="mon-niveau" defer></script>
</svelte:head>

<h1 class="tomber tomber--rouge">Inventions de <time>{data.annee}</time></h1>

<div id="bac-vert" class="recipient vert"></div>
<div id="bac-rouge" class="recipient rouge"></div>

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
