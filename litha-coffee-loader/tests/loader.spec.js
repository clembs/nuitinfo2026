import { expect, test } from '@playwright/test';

test('headless browser runner is ready', async ({ page }) => {
  await page.setContent('<p data-testid="ready">ready</p>');
  await expect(page.getByTestId('ready')).toHaveText('ready');
});
