<script lang="ts">
  import { resolve } from '$app/paths';

  interface InventionResumee {
    id: number;
    slug: string;
    titre: string;
    imageUrl: string;
    /** Début du contenu, coupé visuellement à quelques lignes. */
    extrait: string;
    annee: { annees: string };
  }

  interface Props {
    inventions: InventionResumee[];
    /** Balise des titres de carte, selon le niveau de titre de la section parente. */
    baliseTitre?: 'h2' | 'h3';
    /** Affiche l'année sur chaque carte (inutile quand la liste est déjà groupée par année). */
    afficherAnnee?: boolean;
    /** Message affiché quand la liste est vide. */
    messageVide?: string;
  }

  let {
    inventions,
    baliseTitre = 'h2',
    afficherAnnee = true,
    messageVide = 'Aucune invention pour le moment.',
  }: Props = $props();
</script>

{#if inventions.length > 0}
  <ul>
    {#each inventions as invention (invention.id)}
      <li>
        <a
          href={resolve('/[annee=annee]/[inventionslug]', {
            annee: Number(invention.annee.annees),
            inventionslug: invention.slug,
          })}
        >
          <article>
            {#if invention.imageUrl}
              <img src={invention.imageUrl} alt="" loading="lazy" />
            {/if}
            <svelte:element this={baliseTitre}>{invention.titre}</svelte:element>
            {#if afficherAnnee}
              <p class="annee"><time>{invention.annee.annees}</time></p>
            {/if}
            <p class="extrait">{invention.extrait}</p>
          </article>
        </a>
      </li>
    {/each}
  </ul>
{:else}
  <p class="vide">{messageVide}</p>
{/if}

<style lang="scss">
  ul {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 16rem), 1fr));
    gap: 1.5rem;
    list-style: none;
  }

  a {
    display: block;
    block-size: 100%;
    border: 1px solid var(--color-100);
    border-radius: 0.5rem;
    color: var(--color-850);
    transition:
      border-color 150ms ease-out,
      background-color 150ms ease-out;

    &:hover {
      border-color: var(--color-500);
      background-color: var(--color-40);
    }

    &:focus-visible {
      outline: 2px solid var(--color-500);
      outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  }

  article {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.75rem;
  }

  img {
    aspect-ratio: 4 / 3;
    inline-size: 100%;
    margin-block-end: 0.5rem;
    border-radius: 0.25rem;
    background-color: var(--color-40);
    object-fit: cover;
  }

  :is(h2, h3) {
    font-size: 1.125rem;
    font-weight: 500;
  }

  .annee {
    color: var(--color-600);
    font-size: 0.875rem;
    font-variant-numeric: tabular-nums;
  }

  .extrait {
    display: -webkit-box;
    overflow: hidden;
    margin-block-start: 0.25rem;
    color: var(--color-700);
    font-size: 0.875rem;
    line-height: 1.4;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
  }

  .vide {
    color: var(--color-600);
  }
</style>
