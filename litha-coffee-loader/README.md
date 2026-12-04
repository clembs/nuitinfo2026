# litha-coffee-loader

Modale de chargement **Café Litha** : une machine à café 3D, sans React, Vue ni Angular. Le composant se monte dans le site **Mussim**. Le dossier `demo/` est une vitrine à part, pour le présenter et le tester.

## Installation

```bash
cd litha-coffee-loader
npm install
```

Three.js n’est pas une dépendance npm. La scène le charge depuis un CDN au moment de l’affichage. Sans WebGL ou sans réseau, une machine simplifiée s’affiche à la place.

## Démo

```bash
npm run dev
```

Ouvre [http://localhost:5173/](http://localhost:5173/). La page montre la machine : choix de l’époque, choix du café, son, remplissage, puis la tasse retournée sur la pousse pour faire grandir l’arbre.

## Build

```bash
npm run build
```

Produit un seul module ES :

```text
dist/index.js    101 Ko    gzip 39 Ko
```

Le CSS est inclus dans ce fichier. La démo n’est pas dans `dist/`.

Utilisation après build :

```js
import CoffeeLoader from 'litha-coffee-loader';
```

Depuis les sources, comme la démo :

```js
import { CoffeeLoader } from './src/index.js';
```

## Utilisation

```js
const loader = new CoffeeLoader();

loader.show({
  era: '2026',
  drink: 'espresso',
});

loader.update(35);
loader.update(100);
loader.stop();
```

`show()`, `update()` et `stop()` renvoient le loader. `loader.visible` vaut `true` tant que la modale est ouverte.

`show()` seul ouvre la modale sur la progression déjà connue (0 % au départ) et affiche une barre chiffrée. Il n’y a pas de barre indéterminée. `update(valeur)` fixe la progression entre 0 et 100. À 100 %, la modale reste ouverte : on peut encore retourner la tasse sur la pousse. `stop()` la ferme.

`stop()` masque la modale, rend les clics à la page, coupe le son et redonne le focus.

## Options

Toutes sont facultatives, au constructeur ou dans `show()`.

| Option | Défaut | Rôle |
|---|---|---|
| `era` | `'2026'` | `'2026'`, `'2036'` ou `'2046'`. Une autre valeur revient à 2026. |
| `drink` | `'espresso'` | Boisson affichée sur la machine. |
| `sound` | `false` | Son uniquement si `true`. |
| `reducedMotion` | préférence système | `true` limite les animations, `false` les laisse, `null` suit le système. |
| `messages` | textes Litha | Chaîne, fonction `(progression, contexte) => texte`, objet par étape, ou tableau. `null` rend les textes d’origine. |
| `colors` | couleurs de l’époque | Objet ci-dessous. `null` retire les couleurs imposées. |

### Couleurs

Les clés deviennent des variables CSS sur la modale. Un style extérieur qui redéfinit `--litha-*` hors de la couche interne l’emporte aussi.

```js
loader.show({
  colors: {
    accent: '#143814',
    background: '#e3ecd9',
    ink: '#1f3d2f',
    coffee: '#4a2410',
    crema: '#c4a574',
    foam: '#fff6ea',
    panel: 'rgba(255,255,255,0.9)',
  },
});
```

| Clé | Variable |
|---|---|
| `accent` | `--litha-accent` |
| `background` | `--litha-bg` |
| `ink` | `--litha-ink` |
| `coffee` | `--litha-coffee` |
| `crema` | `--litha-crema` |
| `foam` | `--litha-foam` |
| `panel` | `--litha-panel` |

### Messages

```js
loader.show({ messages: 'Le musée ouvre ses portes.' });

loader.show({
  messages: {
    start: 'On s’échauffe.',
    low: 'Mouture.',
    mid: 'Ça coule.',
    high: 'Presque.',
    done: 'C’est servi.',
  },
});
```

Sans message personnalisé, `src/messages.js` choisit une phrase selon l’époque et la progression (début, avant 25 %, 50 %, 75 %, terminé).

### Boissons

`espresso`, `ristretto`, `lungo`, `café long`, `americano`, `cappuccino`, `latte macchiato`, `flat white`, `café latte`, `cortado`, `moka`, `macchiato`, `chocolat chaud`.

Les alias `latte`, `mocha`, `chocolat` et `cafe long` sont reconnus. Une boisson inconnue reste affichée dans les textes, et la machine 3D conserve la précédente.

### Époques

L’époque change les couleurs, la lumière de la scène et le ton des phrases. Le goût annoncé reste celui de Café Litha : même exigence, autre ambiance.

- **2026** — atelier, bois, tasse sur la table.
- **2036** — lumière plus douce, transport à la voile.
- **2046** — fond sombre, accent menthe, café orbital.

## Tests

```bash
npx playwright install
npm test
```

Les tests ouvrent la démo et bloquent le CDN Three.js, donc ils vérifient la modale et le repli, pas le rendu WebGL.

## Intégration Mussim

Importer `dist/index.js` (ou le paquet publié), créer un `CoffeeLoader`, puis appeler `show`, `update` et `stop` depuis le chargement de la page. La vitrine `demo/` ne fait pas partie du site Mussim.
