import { CoffeeLoader } from '../src/index.js';

const DRINKS = [
  ['espresso', 'Espresso'],
  ['ristretto', 'Ristretto'],
  ['lungo', 'Lungo'],
  ['café long', 'Café long'],
  ['americano', 'Americano'],
  ['cappuccino', 'Cappuccino'],
  ['latte macchiato', 'Latte macchiato'],
  ['flat white', 'Flat white'],
  ['café latte', 'Café latte'],
  ['cortado', 'Cortado'],
  ['moka', 'Moka'],
  ['macchiato', 'Macchiato'],
  ['chocolat chaud', 'Chocolat chaud'],
];

const ERAS = ['2026', '2036', '2046'];

const loader = new CoffeeLoader();
const pageTarget = document.getElementById('page-target');
const pageClicks = document.getElementById('page-clicks');

const bar = document.createElement('div');
bar.className = 'demo-bar';
bar.innerHTML = `
  <div class="demo-row" data-eras></div>
  <div class="demo-row" data-drinks></div>
  <div class="demo-row">
    <button type="button" data-close>Fermer</button>
    <label class="demo-sound"><input data-sound type="checkbox" /> Son</label>
  </div>
  <p class="demo-hint">Choisissez un café, remplissez la tasse, puis retournez-la sur la pousse pour faire grandir l’arbre.</p>
`;
loader.dialog.prepend(bar);

const eraRow = bar.querySelector('[data-eras]');
const drinkRow = bar.querySelector('[data-drinks]');
const soundInput = bar.querySelector('[data-sound]');

for (const era of ERAS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = era;
  button.dataset.era = era;
  button.addEventListener('click', () => loader.show({ era }));
  eraRow.append(button);
}

for (const [value, label] of DRINKS) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.dataset.drink = value;
  button.addEventListener('click', () => loader.show({ drink: value }));
  drinkRow.append(button);
}

function mark() {
  eraRow.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.era === loader.root.dataset.era));
  });
  drinkRow.querySelectorAll('button').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.drink === loader.root.dataset.drink));
  });
  soundInput.checked = loader.root.dataset.sound === 'on';
}

const show = loader.show.bind(loader);
const update = loader.update.bind(loader);
const stop = loader.stop.bind(loader);

loader.show = function (options) {
  const result = show(options);
  mark();
  return result;
};

loader.update = function (value) {
  return update(value);
};

loader.stop = function () {
  const result = stop();
  mark();
  return result;
};

bar.querySelector('[data-close]').addEventListener('click', () => {
  loader.stop();
  document.querySelector('.page').classList.add('is-closed');
});
soundInput.addEventListener('change', () => loader.show({ sound: soundInput.checked }));

pageTarget.addEventListener('click', () => {
  pageClicks.textContent = String(Number(pageClicks.textContent) + 1);
});

window.loader = loader;
window.loaderDemo = {
  loader,
  show(options) {
    return loader.show(options);
  },
  update(value) {
    return loader.update(value);
  },
  stop() {
    return loader.stop();
  },
};

loader.show();
