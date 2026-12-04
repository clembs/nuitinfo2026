<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { onDestroy } from 'svelte';
  import { demonterVignette, monterVignette } from 'poumon-filtre-urbain';
  import favicon from '#lib/assets/favicon.svg';
  import FriseChronologique from '#lib/components/FriseChronologique.svelte';
  import '#lib/styles/global.scss';

  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();

  // Vignette 3D du Poumon-Filtre urbain, fixe en haut à droite. Remontée à chaque navigation
  // pour que le bouton « Site du musée » de l'expérience ramène à la page courante.
  afterNavigate(() => {
    void monterVignette({ href: resolve('/poumon-filtre') });
  });
  onDestroy(demonterVignette);
</script>

<svelte:head>
  <link rel="icon" href={favicon} />
</svelte:head>

<main>
  {@render children()}
</main>

<footer>
  <FriseChronologique />
</footer>

<style lang="scss">
  main {
    flex: 1;
    inline-size: min(100% - 3rem, 72rem);
    margin-inline: auto;
    padding-block: 2.5rem;
  }

  footer {
    position: sticky;
    inset-block-end: 0;
    z-index: 1;
    padding-inline: 1.5rem;
    background-color: var(--color-white);
    border-block-start: 1px solid var(--color-200);
  }
</style>
