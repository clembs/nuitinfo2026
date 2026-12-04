<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import type { Attachment } from 'svelte/attachments';

  type Niveau = 'decennie' | 'lustre' | 'annee';

  interface Props {
    /** Première année de la frise, qui ouvre la première décennie. */
    debut?: number;
    /** Dernière année de la frise (incluse). */
    fin?: number;
  }

  let { debut = 2026, fin = 2046 }: Props = $props();

  // Année de la route courante (/[annee] et /[annee]/[inventionslug]), sinon aucune
  const anneeSelectionnee = $derived(
    page.params.annee === undefined ? null : Number(page.params.annee),
  );

  const marqueurs = $derived(
    Array.from({ length: fin - debut + 1 }, (_, ecart) => ({
      annee: debut + ecart,
      niveau: niveauDe(ecart),
    })),
  );

  function niveauDe(ecart: number): Niveau {
    if (ecart % 10 === 0) return 'decennie';
    if (ecart % 5 === 0) return 'lustre';
    return 'annee';
  }

  /**
   * Centre horizontalement l'année sélectionnée quand la frise défile (petits écrans).
   * L'attachement est recréé, donc réexécuté, à chaque changement de sélection.
   */
  function centrerSur(annee: number | null): Attachment<HTMLElement> {
    return (frise) => {
      if (annee === null) return;

      const marqueur = Array.from(frise.querySelectorAll('time'))
        .find((libelle) => libelle.textContent === String(annee))
        ?.closest('li');
      if (!marqueur) return;

      // Attend la frame suivante, pour que la mise en page soit stable (notamment à l'hydratation)
      const frame = requestAnimationFrame(() => {
        frise.scrollTo({
          left: marqueur.offsetLeft - (frise.clientWidth - marqueur.offsetWidth) / 2,
        });
      });

      return () => cancelAnimationFrame(frame);
    };
  }
</script>

<nav aria-label="Frise chronologique" {@attach centrerSur(anneeSelectionnee)}>
  <ol>
    {#each marqueurs as { annee, niveau } (annee)}
      <li>
        <a
          href={resolve('/[annee=annee]', { annee })}
          class={niveau}
          aria-current={annee === anneeSelectionnee ? 'date' : undefined}
        >
          <time>{annee}</time>
        </a>
      </li>
    {/each}
  </ol>
</nav>

<style lang="scss">
  nav {
    --hauteur-trait-max: 1.25rem;
    --largeur-min-annee: 2.5rem;
    --transition: 150ms ease-out;

    // Référence pour offsetLeft, utilisé lors du centrage de l'année sélectionnée
    position: relative;

    // Les media queries n'acceptent pas les variables CSS : le point de rupture reste en dur
    @media (width < 900px) {
      overflow-x: auto;
      scrollbar-width: thin;
      scrollbar-color: var(--color-200) transparent;

      @media (prefers-reduced-motion: no-preference) {
        scroll-behavior: smooth;
      }
    }
  }

  ol {
    display: flex;
    list-style: none;
  }

  li {
    flex: 1 1 0;
    min-inline-size: 0;

    // Sous le point de rupture, chaque année garde sa largeur : la frise défile.
    @media (width < 900px) {
      flex: 1 0 var(--largeur-min-annee);
    }
  }

  a {
    --couleur-trait: var(--color-200);
    --hauteur-trait: 0.5rem;

    position: relative;
    display: flex;
    justify-content: center;
    padding-block: calc(var(--hauteur-trait-max) + 0.25rem) 0.25rem;
    border-radius: 0.25rem;
    color: var(--color-850);
    font-size: 0.875rem;
    line-height: 1.25;
    font-variant-numeric: tabular-nums;

    // Le trait du marqueur, suspendu à la ligne de la frise
    &::before {
      content: '';
      position: absolute;
      inset-block-start: 0;
      inset-inline-start: 50%;
      translate: -50% 0;
      inline-size: 2px;
      block-size: var(--hauteur-trait);
      background-color: var(--couleur-trait);
      transition: background-color var(--transition);
    }

    time {
      position: relative;
      padding: 0.125rem 0.375rem;
      border-radius: 0.25rem;
      white-space: nowrap;
      transition:
        opacity var(--transition),
        background-color var(--transition),
        color var(--transition);
    }

    &.decennie {
      --couleur-trait: var(--color-850);
      --hauteur-trait: var(--hauteur-trait-max);

      font-weight: 600;
    }

    &.lustre {
      --couleur-trait: var(--color-600);
      --hauteur-trait: 0.875rem;

      color: var(--color-600);
    }

    // Années sans libellé : l'année reste lisible par les lecteurs d'écran
    // et s'affiche en infobulle au survol ou au focus.
    &.annee time {
      opacity: 0;
    }

    &.annee:not([aria-current]):is(:hover, :focus-visible) time {
      z-index: 1;
      opacity: 1;
      background-color: var(--color-850);
      color: var(--color-white);
    }

    &:is(:hover, :focus-visible) {
      --couleur-trait: var(--color-500);
    }

    &:focus-visible {
      outline: 2px solid var(--color-500);
      outline-offset: -2px;
    }

    &[aria-current] {
      --couleur-trait: var(--color-500);
      --hauteur-trait: var(--hauteur-trait-max);

      font-weight: 600;

      time {
        opacity: 1;
        background-color: var(--color-500);
        color: var(--color-white);
      }
    }

    @media (prefers-reduced-motion: reduce) {
      &::before,
      time {
        transition: none;
      }
    }
  }
</style>
