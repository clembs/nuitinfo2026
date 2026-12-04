# poumon-filtre-urbain

Vignette 3D du Poumon-Filtre urbain, fixe en haut à droite du site (15 % de la hauteur de l'écran). Un clic ouvre l'expérience 3D complète (musée, simulations), qui a un bouton « ← Site du musée » pour revenir.

Tout est inclus (three.js, GSAP, Lenis, modèles 3D) : aucune dépendance, marche sans Internet.

## Brancher au projet principal (site du musée, SvelteKit)

Déjà fait sur la branche `poumon-filtre` de https://github.com/clembs/nuitinfo2026 (à fusionner dans `sujet-national`). Pour le refaire ailleurs, 3 étapes :

**1. Installer le paquet**

```sh
npm install -D poumon-filtre-urbain
bun install   # si le projet utilise aussi bun
```

**2. Servir l'expérience 3D sur `/poumon-filtre`** : créer `src/routes/poumon-filtre/+server.ts`

```ts
// Un seul fichier HTML autonome : rien d'autre à copier dans static/
import experience from 'poumon-filtre-urbain/experience/index.html?raw';

import type { RequestHandler } from './$types';

export const GET: RequestHandler = () =>
  new Response(experience, {
    headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'public, max-age=3600',
    },
  });
```

**3. Afficher la vignette sur toutes les pages** : dans `src/routes/+layout.svelte`

```svelte
<script lang="ts">
  import { afterNavigate } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { onDestroy } from 'svelte';
  import { demonterVignette, monterVignette } from 'poumon-filtre-urbain';
  // … imports existants

  // remontée à chaque navigation : le bouton « ← Site du musée » ramène à la page courante
  afterNavigate(() => {
    void monterVignette({ href: resolve('/poumon-filtre') });
  });
  onDestroy(demonterVignette);
</script>
```

**Vérifier** : `npm run dev`, l'arbre apparaît en haut à droite de chaque page ; un clic ouvre le musée 3D sur `/poumon-filtre` ; « ← Site du musée » ramène à la page de départ.

**Mettre à jour** : `npm install -D poumon-filtre-urbain@latest` (puis `bun install`).

## Autres sites

### 1. Installer

Depuis npm (https://www.npmjs.com/package/poumon-filtre-urbain) :

```sh
npm install poumon-filtre-urbain
```

Sans publier : dans ce dépôt, `cd paquet && npm pack` produit `poumon-filtre-urbain-1.0.2.tgz`. Copier ce fichier dans le projet principal puis :

```sh
npm install ./poumon-filtre-urbain-1.0.2.tgz
```

### 2. Copier l'expérience dans les fichiers statiques du site

```sh
npx poumon-filtre-urbain public/poumon-filtre
```

Le dossier dépend du framework : `public/` (Vite, React, Vue, Next.js), `static/` (SvelteKit), ou la racine du site en HTML simple. L'expérience est alors servie à `/poumon-filtre/index.html`. Astuce : ajouter `"postinstall": "poumon-filtre-urbain public/poumon-filtre"` aux scripts du projet principal pour la recopier à chaque installation.

### 3. Afficher la vignette

```js
import { monterVignette } from 'poumon-filtre-urbain';
monterVignette({ href: '/poumon-filtre/index.html' });
```

Le lien de retour pointe vers la page courante.

React / Next.js (dans le layout, pour l'avoir sur toutes les pages) :

```jsx
'use client';
import { useEffect } from 'react';
import { monterVignette, demonterVignette } from 'poumon-filtre-urbain';

export default function PoumonFiltre() {
  useEffect(() => { monterVignette({ href: '/poumon-filtre/index.html' }); return demonterVignette; }, []);
  return null;
}
```

Vue (`App.vue`) :

```js
import { onMounted, onUnmounted } from 'vue';
import { monterVignette, demonterVignette } from 'poumon-filtre-urbain';
onMounted(() => monterVignette({ href: '/poumon-filtre/index.html' }));
onUnmounted(demonterVignette);
```

HTML simple, sans outil de build :

```html
<script src="node_modules/poumon-filtre-urbain/vignette.js" defer></script>
<poumon-filtre-3d sans-texte href="poumon-filtre/index.html"></poumon-filtre-3d>
```

Sans `?retour=` dans l'adresse, le bouton « ← Site du musée » ramène à la page précédente.

## API

- `monterVignette(options)` : pose la vignette fixe. Options : `href` (adresse de l'expérience, par défaut `poumon-filtre/index.html`, en chemin relatif), `hauteur` (`'15vh'`), `marge` (`'16px'`), `croissance` (de 0 à 1 : stade de l'arbre, 1 = adulte).
- `demonterVignette()` : la retire.
- `definirVignette()` : charge seulement l'élément `<poumon-filtre-3d>` pour le placer soi-même (attributs `href`, `titre`, `sans-texte` ; propriété `croissance`).

Aucun code ne touche au navigateur à l'import, donc le paquet marche avec le rendu côté serveur (SSR).
