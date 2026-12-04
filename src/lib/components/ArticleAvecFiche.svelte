<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    /** Nom de la fiche pour les lecteurs d'écran, par exemple « Fiche de l'invention ». */
    libelleFiche: string;
    imageUrl: string;
    /** Format de l'image de la fiche : paysage (illustration) ou carré (portrait). */
    formatImage?: 'paysage' | 'portrait';
    /** Titre de la page, fil d'Ariane… */
    entete: Snippet;
    /** Lignes de la fiche : des paires `<div><dt>…</dt><dd>…</dd></div>`, placées dans un `<dl>`. */
    fiche: Snippet;
    /** Contenu principal. */
    children: Snippet;
  }

  let {
    libelleFiche,
    imageUrl,
    formatImage = 'paysage',
    entete,
    fiche,
    children,
  }: Props = $props();
</script>

<article>
  <header>
    {@render entete()}
  </header>

  <!-- Fiche récapitulative, à la manière des infobox de Wikipédia -->
  <aside aria-label={libelleFiche}>
    {#if imageUrl}
      <img src={imageUrl} alt="" class={formatImage} />
    {/if}
    <dl>
      {@render fiche()}
    </dl>
  </aside>

  <div class="contenu">
    {@render children()}
  </div>
</article>

<style lang="scss">
  article {
    --largeur-fiche: 20rem;

    display: grid;
    grid-template-areas:
      'entete'
      'fiche'
      'contenu';
    gap: 1.5rem;
    max-inline-size: 64rem;
    margin-inline: auto;

    // Desktop : le contenu à gauche, la fiche à droite (même point de rupture que la frise)
    @media (width >= 900px) {
      grid-template-columns: minmax(0, 1fr) var(--largeur-fiche);
      grid-template-areas:
        'entete entete'
        'contenu fiche';
      align-items: start;
      column-gap: 3rem;
    }

    // Liens des snippets d'en-tête (fil d'Ariane) et de fiche ;
    // ceux du contenu (cartes d'inventions…) gardent leur propre style
    :is(header, aside) :global(a) {
      color: var(--color-600);
      text-decoration: underline;
      text-decoration-color: var(--color-200);
      text-underline-offset: 0.2em;

      &:hover {
        color: var(--color-500);
        text-decoration-color: currentColor;
      }

      &:focus-visible {
        border-radius: 0.125rem;
        outline: 2px solid var(--color-500);
        outline-offset: 2px;
      }
    }
  }

  header {
    grid-area: entete;
  }

  aside {
    grid-area: fiche;
    display: grid;
    gap: 0.75rem;
    padding: 0.75rem;
    border: 1px solid var(--color-100);
    border-radius: 0.5rem;
    background-color: var(--color-40);
  }

  .contenu {
    grid-area: contenu;
    display: grid;
    gap: 1rem;
  }

  img {
    inline-size: 100%;
    border-radius: 0.25rem;
    background-color: var(--color-100);
    object-fit: cover;

    &.paysage {
      aspect-ratio: 4 / 3;
    }

    &.portrait {
      aspect-ratio: 1;
    }
  }

  dl {
    font-size: 0.875rem;

    // Une ligne par métadonnée : intitulé à gauche, valeur(s) à droite
    :global {
      > div {
        display: grid;
        grid-template-columns: 7.5rem minmax(0, 1fr);
        column-gap: 0.75rem;
        padding-block: 0.5rem;

        & + div {
          border-block-start: 1px solid var(--color-100);
        }
      }

      dt {
        color: var(--color-600);
      }

      dd {
        grid-column: 2;
        font-weight: 500;
      }
    }
  }
</style>
