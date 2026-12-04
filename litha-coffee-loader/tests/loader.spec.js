import { expect, test } from '@playwright/test';

const loader = (page) => page.locator('.litha-coffee-loader');

test.beforeEach(async ({ page }) => {
  await page.route('**/three.min.js', (route) => route.abort());
  await page.goto('/');
  await expect(loader(page)).toHaveAttribute('data-state', 'visible');
});

test('la machine s’ouvre et stop la referme', async ({ page }) => {
  const root = loader(page);
  await expect(root).toHaveAttribute('aria-hidden', 'false');
  await expect(root).toHaveCSS('pointer-events', 'auto');
  await page.evaluate(() => window.loader.stop());
  await expect(root).toHaveAttribute('data-state', 'hidden');
  await expect(root).toHaveAttribute('aria-hidden', 'true');
  await expect(root).toHaveCSS('pointer-events', 'none');
  await page.evaluate(() => window.loader.show());
  await expect(root).toHaveAttribute('data-state', 'visible');
});

test('update fait passer la tasse de 0 à 100', async ({ page }) => {
  await page.evaluate(() => window.loader.update(0));
  await expect(page.locator('[data-progress-label]')).toHaveText('0');
  await expect(loader(page)).toHaveAttribute('data-progress', '0');
  await expect(page.locator('[data-message]')).toContainText('Réveil de la machine');
  await page.evaluate(() => window.loader.update(100));
  await expect(page.locator('[data-progress-label]')).toHaveText('100');
  await expect(loader(page)).toHaveAttribute('data-progress', '100');
  await expect(page.locator('[data-message]')).toContainText('prêt');
});

test('stop libère les clics de la page', async ({ page }) => {
  const target = page.getByTestId('page-target');
  const box = await target.boundingBox();
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await expect(page.getByTestId('page-clicks')).toHaveText('0');
  await page.evaluate(() => window.loader.stop());
  await target.click();
  await expect(page.getByTestId('page-clicks')).toHaveText('1');
});

test('les époques changent le message de la machine', async ({ page }) => {
  const root = loader(page);
  const eras = [
    ['2036', 'Drone-barista'],
    ['2046', 'machine à café orbitale'],
    ['2026', 'Réveil de la machine'],
  ];
  for (const [era, text] of eras) {
    await page.evaluate((value) => {
      window.loader.update(0);
      window.loader.show({ era: value });
    }, era);
    await expect(root).toHaveAttribute('data-era', era);
    await expect(page.locator('[data-message]')).toContainText(text);
  }
});

test('choisir un café le change sur la machine', async ({ page }) => {
  const root = loader(page);
  const drinks = [
    ['espresso', 'Espresso'],
    ['café long', 'Lungo'],
    ['cappuccino', 'Cappuccino'],
    ['café latte', 'Café latte'],
    ['chocolat chaud', 'Chocolat chaud'],
  ];
  for (const [drink, label] of drinks) {
    await page.evaluate((value) => window.loader.show({ drink: value }), drink);
    await expect(root).toHaveAttribute('data-drink', drink);
    await expect(page.locator('.lm__drink')).toHaveText(label);
  }
});

test('un message personnalisé remplace le texte, puis le vide le rend', async ({ page }) => {
  await page.evaluate(() => window.loader.show({ messages: 'Service exceptionnel du musée' }));
  await expect(page.locator('[data-message]')).toHaveText('Service exceptionnel du musée');
  await page.evaluate(() => window.loader.update(80));
  await expect(page.locator('[data-message]')).toHaveText('Service exceptionnel du musée');
  await page.evaluate(() => window.loader.show({ messages: null }));
  await expect(page.locator('[data-message]')).toContainText('Presque prêt');
});

test('les couleurs personnalisées écrivent les variables --litha-*', async ({ page }) => {
  const root = loader(page);
  await page.evaluate(() => window.loader.show({
    colors: {
      accent: '#ff00aa',
      background: '#fff1f4',
      ink: '#3a1020',
      coffee: '#6b2a12',
      crema: '#e7b08a',
      foam: '#fff8f4',
      panel: '#ffe4ec',
    },
  }));
  await expect(root).toHaveAttribute('style', /--litha-accent:\s*#ff00aa/i);
  await expect(root).toHaveAttribute('style', /--litha-bg:\s*#fff1f4/i);
  await expect(root).toHaveAttribute('style', /--litha-coffee:\s*#6b2a12/i);
  await page.evaluate(() => window.loader.show({ colors: null }));
  await expect(root).not.toHaveAttribute('style', /--litha-accent/);
});

test('le son est muet tant qu’il n’est pas activé', async ({ page }) => {
  const root = loader(page);
  await expect(root).toHaveAttribute('data-sound', 'off');
  await page.evaluate(() => window.loader.show({ sound: true }));
  await expect(root).toHaveAttribute('data-sound', 'on');
  await page.evaluate(() => window.loader.show({ sound: false }));
  await expect(root).toHaveAttribute('data-sound', 'off');
});

test('le mouvement réduit suit l’option et le système', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  const root = loader(page);
  await expect(root).toHaveAttribute('data-reduced-motion', 'true');
  await page.evaluate(() => window.loader.show({ reducedMotion: false }));
  await expect(root).toHaveAttribute('data-reduced-motion', 'false');
  await page.evaluate(() => window.loader.show({ reducedMotion: true }));
  await expect(root).toHaveAttribute('data-reduced-motion', 'true');
  await page.evaluate(() => window.loader.show({ reducedMotion: null }));
  await expect(root).toHaveAttribute('data-reduced-motion', 'true');
});
