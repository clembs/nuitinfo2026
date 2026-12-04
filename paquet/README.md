# poumon-filtre-urbain

Vignette 3D du Poumon-Filtre urbain, fixe en haut à droite du site (15 % de la hauteur de l'écran). Un clic ouvre l'expérience 3D complète.

## Installation

```sh
npm install poumon-filtre-urbain
npx poumon-filtre-urbain public/poumon-filtre   # copie l'expérience (index.html) dans le site
```

## Usage

```js
import { monterVignette } from 'poumon-filtre-urbain';
monterVignette();   // sur chaque page, après le chargement
```

Options : `href` (adresse de l'expérience, par défaut `poumon-filtre/index.html` avec un lien de retour vers la page courante), `hauteur` (`'15vh'`), `marge` (`'16px'`), `croissance` (0 à 1).

`demonterVignette()` la retire. `definirVignette()` charge seulement l'élément `<poumon-filtre-3d>` pour le placer soi-même.

Sans outil de build : `<script src="node_modules/poumon-filtre-urbain/vignette.js" defer></script>` puis `<poumon-filtre-3d sans-texte href="poumon-filtre/index.html"></poumon-filtre-3d>`.

Marche sans Internet : three.js est inclus dans `vignette.js` (et three.js, GSAP, Lenis dans l'expérience).
