<script lang="ts">
  import { resolve } from '$app/paths';
  import ArticleAvecFiche from '#lib/components/ArticleAvecFiche.svelte';
  import { dateIso, formaterDate, paragraphes } from '#lib/texte.js';

  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const invention = $derived(data.invention);
  const annee = $derived(Number(invention.annee.annees));
</script>

<svelte:head>
  <title>{invention.titre}</title>
  <script src="pingu-jeu.js" data-niveau="mon-niveau" defer>
    window.PinguNiveaux = [
      {
        id: 'mon-niveau',
        crayons: { rouge: { traits: 3, longueur: 900 } }
      }
    ];
  </script>

  <script src="pingu-jeu.js" data-niveau="mon-niveau" defer></script>
</svelte:head>

<div id="bac-rouge" class="recipient rouge"></div>
<div id="bac-vert" class="recipient vert"></div>

<p class="tomber tomber--rouge">À découvrir : {invention.titre}</p>
<p class="tomber tomber--vert">Cette invention date de {annee}.</p>

<ArticleAvecFiche libelleFiche="Fiche de l'invention" imageUrl={invention.imageUrl}>
  {#snippet entete()}
    <nav aria-label="Fil d'Ariane">
      <ol>
        <li><a href={resolve('/')}>Toutes les inventions</a></li>
        <li><a href={resolve('/[annee=annee]', { annee })}><time>{annee}</time></a></li>
      </ol>
    </nav>

    <h1>{invention.titre}</h1>
  {/snippet}

  {#snippet fiche()}
    <div>
      <dt>Année</dt>
      <dd>
        <a href={resolve('/[annee=annee]', { annee })}><time>{annee}</time></a>
      </dd>
    </div>

    <div>
      <dt>Date de création</dt>
      <dd>
        <time datetime={dateIso(invention.dateCreation)}>
          {formaterDate(invention.dateCreation)}
        </time>
      </dd>
    </div>

    {#if invention.inventeurs.length > 0}
      <div>
        <dt>{invention.inventeurs.length > 1 ? 'Inventeurs' : 'Inventeur'}</dt>
        {#each invention.inventeurs as inventeur (inventeur.id)}
          <dd>
            <a href={resolve('/inventeur/[inventeurid=entier]', { inventeurid: inventeur.id })}>
              {inventeur.prenom}
              {inventeur.nom}
            </a>
          </dd>
        {/each}
      </div>
    {/if}

    {#if invention.thematiques.length > 0}
      <div>
        <dt>{invention.thematiques.length > 1 ? 'Thématiques' : 'Thématique'}</dt>
        {#each invention.thematiques as thematique (thematique.id)}
          <dd>
            <a href={resolve('/thematique/[thematiqueid=entier]', { thematiqueid: thematique.id })}>
              {thematique.libelle}
            </a>
          </dd>
        {/each}
      </div>
    {/if}
  {/snippet}

  {#each paragraphes(invention.contenu) as paragraphe, index (index)}
    <p>{paragraphe}</p>
  {/each}
</ArticleAvecFiche>

<style lang="scss">
  nav ol {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-block-end: 0.5rem;
    list-style: none;
    font-size: 0.875rem;

    li + li::before {
      content: '/';
      margin-inline-end: 0.5rem;
      color: var(--color-200);
    }
  }
</style>
