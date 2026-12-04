import { CoffeeLoader } from '../src/index.js';

const loader = new CoffeeLoader();
const pageTarget = document.getElementById('page-target');
const pageClicks = document.getElementById('page-clicks');

loader.show();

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
