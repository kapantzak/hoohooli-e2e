import { AccountPage } from '../pages/account-page';
import { HomePage } from '../pages/home-page';
import { test, expect } from './fixtures';
import { allowsTestOrders } from './preview';

test.use({ viewport: { width: 390, height: 844 } });

test('registers, saves an address, logs out and logs in again', async ({ page }) => {
  // It creates a customer on every run, so never on the live shop.
  test.skip(!allowsTestOrders, 'only on a local shop or an allowed preview');

  const unique = `${Date.now()}-${test.info().parallelIndex}`;
  const email = `e2e-${unique}@example.com`;
  const password = `e2e-${unique}`;
  const account = new AccountPage(page);
  const heading = page.getByRole('heading', { level: 1, name: 'Ο λογαριασμός μου' });

  await page.goto('/about');
  await new HomePage(page).rejectCookies();
  await account.openFromMenu('Σύνδεση');
  await account.register(email, password);

  // Back where the customer started.
  await expect(page).toHaveURL('/about');
  await account.openFromMenu('Ο λογαριασμός μου');
  await expect(heading).toBeVisible();
  await account.addAddress('Λάρισα', 'Θεσσαλία', '41221');
  await expect(account.address('Λάρισα')).toBeVisible();

  // The next person at this browser sees nothing of the customer.
  await account.button('Αποσύνδεση').click();
  await expect(page).toHaveURL('/');
  await page.goBack();
  await expect(page).toHaveURL('/account/login');
  await expect(account.address('Λάρισα')).toHaveCount(0);

  await page.goto('/account/login');
  await account.logIn(email, 'wrong-password');
  await expect(page.getByText('Λάθος email ή κωδικός')).toBeVisible();
  await account.logIn(email, password);
  await expect(heading).toBeVisible();
  await expect(account.address('Λάρισα')).toBeVisible();
});
