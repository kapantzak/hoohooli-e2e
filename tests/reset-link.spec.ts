import { test, expect } from './fixtures';

// Whoever has the token can change the customer's password.
test('keeps the password-reset token away from the error reports', async ({ page }) => {
  const reports: string[] = [];
  await page.route('**/monitoring?*', async (route) => {
    reports.push(route.request().postData() ?? '');
    await route.fulfill({ json: {} });
  });

  await page.goto('/account/reset-password#token=SECRETTOKEN');
  await expect.poll(() => page.evaluate(() => location.hash)).toBe('');
  // Reports with the timings and the addresses visited follow within seconds.
  await page.waitForTimeout(8000);

  // Other pages do report, so the last check means something.
  await page.goto('/about');
  await expect.poll(() => reports.join('\n'), { timeout: 15000 }).toContain('/about');
  expect(reports.join('\n')).not.toContain('SECRETTOKEN');
});
