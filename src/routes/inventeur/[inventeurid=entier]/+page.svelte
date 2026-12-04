<script lang="ts">
  import ArticleAvecFiche from '#lib/components/ArticleAvecFiche.svelte';
  import ListeInventions from '#lib/components/ListeInventions.svelte';
  import { dateIso, formaterDate, paragraphes } from '#lib/texte.js';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const inventeur = $derived(data.inventeur);
  const nomComplet = $derived(`${inventeur.prenom} ${inventeur.nom}`);
</script>

<svelte:head>
  <title>{nomComplet}</title>
</svelte:head>

<ArticleAvecFiche
  libelleFiche="Fiche de l'inventeur"
  imageUrl={inventeur.imageUrl}
  formatImage="portrait"
>
  {#snippet entete()}
    <p class="surtitre">Inventeur</p>
    <h1>{nomComplet}</h1>
  {/snippet}

  {#snippet fiche()}
    <div>
      <dt>Naissance</dt>
      <dd>
        <time datetime={dateIso(inventeur.dateNaissance)}>
          {formaterDate(inventeur.dateNaissance)}
        </time>
      </dd>
    </div>

    {#if inventeur.dateDeces}
      <div>
        <dt>Décès</dt>
        <dd>
          <time datetime={dateIso(inventeur.dateDeces)}>{formaterDate(inventeur.dateDeces)}</time>
        </dd>
      </div>
    {/if}

    <div>
      <dt>Inventions</dt>
      <dd>{inventeur.inventions.length}</dd>
    </div>
  {/snippet}

  {#each paragraphes(inventeur.contenu) as paragraphe, index (index)}
    <p>{paragraphe}</p>
  {/each}

  <section aria-labelledby="titre-inventions">
    <h2 id="titre-inventions">Inventions</h2>
    <ListeInventions
      inventions={inventeur.inventions}
      baliseTitre="h3"
      messageVide="Aucune invention recensée pour cet inventeur."
    />
  </section>
</ArticleAvecFiche>

<style lang="scss">
  .surtitre {
    margin-block-end: 0.25rem;
    color: var(--color-600);
    font-size: 0.875rem;
    font-weight: 500;
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  section {
    margin-block-start: 1.5rem;
  }

  h2 {
    margin-block-end: 1.5rem;
  }
</style>
