<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';

  // Les messages passés à error(404, …) dans les load sont déjà en français ;
  // « Not Found » est le message par défaut de SvelteKit quand aucune route ne correspond.
  const message = $derived.by(() => {
    if (page.status !== 404) return 'Une erreur est survenue.';
    if (!page.error || page.error.message === 'Not Found') return 'Page introuvable.';
    return page.error.message;
  });
</script>

<svelte:head>
  <title>Erreur {page.status}</title>
</svelte:head>

<section>
  <h1>{message}</h1>
  <p><a href={resolve('/')}>Revenir à toutes les inventions</a></p>
</section>

<style lang="scss">
  section {
    display: grid;
    gap: 1rem;
  }

  a {
    color: var(--color-600);
    text-decoration: underline;
    text-underline-offset: 0.2em;

    &:hover {
      color: var(--color-500);
    }
  }
</style>
