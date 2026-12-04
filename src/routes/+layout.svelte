<script lang="ts">
  import favicon from '#lib/assets/favicon.svg';
  import FriseChronologique from '#lib/components/FriseChronologique.svelte';
  import '#lib/styles/global.scss';

  import type { LayoutProps } from './$types';

  let { children }: LayoutProps = $props();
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
