# poumon-filtre-urbain

Vignette 3D du Poumon-Filtre urbain, fixe en haut à droite du site (15 % de la hauteur de l'écran). Un clic ouvre l'expérience 3D complète (musée, simulations), qui a un bouton « ← Site du musée » pour revenir.

Tout est inclus (three.js, GSAP, Lenis, modèles 3D) : aucune dépendance, marche sans Internet.

## 1. Installer

Depuis npm (https://www.npmjs.com/package/poumon-filtre-urbain) :

```sh
npm install poumon-filtre-urbain
```

Sans publier : dans ce dépôt, `cd paquet && npm pack` produit `poumon-filtre-urbain-1.0.1.tgz`. Copier ce fichier dans le projet principal puis :

```sh
npm install ./poumon-filtre-urbain-1.0.1.tgz
```

## 2. Copier l'expérience dans les fichiers statiques du site

```sh
npx poumon-filtre-urbain public/poumon-filtre
```

Le dossier dépend du framework : `public/` (Vite, React, Vue, Next.js), `static/` (SvelteKit), ou la racine du site en HTML simple. L'expérience est alors servie à `/poumon-filtre/index.html`. Astuce : ajouter `"postinstall": "poumon-filtre-urbain public/poumon-filtre"` aux scripts du projet principal pour la recopier à chaque installation.

## 3. Afficher la vignette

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
