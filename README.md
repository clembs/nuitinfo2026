# Café Litha — loader de chargement

Modale de chargement pour le site **Mussim** : une machine à café 3D, en JavaScript seul. Trois époques (`2026`, `2036`, `2046`) changent l’ambiance. Le goût, la qualité et l’éthique de Café Litha restent les mêmes.

Le code du composant et la vitrine sont dans [`litha-coffee-loader/`](litha-coffee-loader/).

## Lancer la vitrine

```bash
cd litha-coffee-loader
npm install
npm run dev
```

Puis ouvrir [http://localhost:5173/](http://localhost:5173/).

La page montre la machine : époque, café, son, remplissage, puis la tasse retournée sur la pousse.

## Produire le paquet

```bash
cd litha-coffee-loader
npm run build
```

Le fichier généré est `litha-coffee-loader/dist/index.js` (module ES, CSS inclus, environ 101 Ko, 39 Ko gzip). C’est ce fichier que Mussim importe. La vitrine n’est pas dans `dist/`.

```js
import CoffeeLoader from 'litha-coffee-loader';

const loader = new CoffeeLoader();
loader.show({ era: '2036', drink: 'cappuccino' });
loader.update(60);
loader.stop();
```

Le détail de l’API, des boissons, des couleurs et des messages est dans [`litha-coffee-loader/README.md`](litha-coffee-loader/README.md).

## Tests

```bash
cd litha-coffee-loader
npx playwright install
npm test
```
