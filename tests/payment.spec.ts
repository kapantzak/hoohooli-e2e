import { Page } from '@playwright/test';
import { CheckoutPage } from '../pages/checkout-page';
import { HomePage } from '../pages/home-page';
import { test, expect } from './fixtures';
import { allowsTestOrders, previewHeaders } from './preview';

// These tests place orders, so they never run against the real shop. The shop
// must use Stripe's test keys.
test.skip(!allowsTestOrders, 'Places orders; runs on localhost or an allowed preview only');

// Stripe's published test cards.
const CARDS = {
  accepted: '4242424242424242',
  declined: '4000000000000002',
  asksForApproval: '4000002760003184',
};

const SCREENS = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1280, height: 900 },
};

const TESTS_PER_SCREEN = 5;
/** The first two products are for `purchase.spec.ts`. */
const OTHER_TESTS = 2;

/**
 * Each test starts at another product, so that they do not compete for the last
 * one, and moves on when earlier runs have bought it out.
 */
async function openPaymentStep(page: Page, product: number): Promise<CheckoutPage> {
  await page.goto('/products');
  await new HomePage(page).rejectCookies();
  const buttons = page.getByRole('button', { name: 'Γρήγορη Προσθήκη' });
  await expect(buttons.nth(product)).toBeAttached();
  let next = product;
  await expect(async () => {
    const answer = page.waitForResponse('**/api/cart/add-item');
    await buttons.nth(next).evaluate((button) => (button as HTMLElement).click());
    next += Object.keys(SCREENS).length * TESTS_PER_SCREEN;
    expect((await answer).ok()).toBe(true);
  }).toPass({ timeout: 20_000 });

  const checkout = new CheckoutPage(page);
  await page.goto('/checkout');
  await checkout.fillAddress('Θεσσαλία', '41221');
  await checkout.submitAddress();
  return checkout;
}

async function expectOrder(page: Page) {
  await expect(page).toHaveURL('/checkout/complete', { timeout: 30_000 });
  await expect(page.getByRole('heading', { name: 'Ευχαριστούμε για την παραγγελία!' })).toBeVisible();
  // The next purchase starts with an empty cart.
  await expect(page.getByRole('link', { name: 'Καλάθι αγορών' })).not.toContainText('1');
}

Object.entries(SCREENS).forEach(([screen, viewport], index) => {
  test.describe(`Paying on a ${screen}`, () => {
    test.use({ viewport });
    test.setTimeout(60_000);
    const product = (number: number) => OTHER_TESTS + index * TESTS_PER_SCREEN + number;

    test('by card', async ({ page }) => {
      const checkout = await openPaymentStep(page, product(0));
      await checkout.fillCard(CARDS.accepted);
      await checkout.payButton().click();
      await expectOrder(page);
      await expect(page.getByText('IBAN')).toHaveCount(0);
    });

    test('with a second card after the first is declined', async ({ page }) => {
      const checkout = await openPaymentStep(page, product(1));
      await checkout.fillCard(CARDS.declined);
      await checkout.payButton().click();
      await expect(checkout.message()).toContainText('απορρίφθηκε');
      await checkout.fillCard(CARDS.accepted);
      await checkout.payButton().click();
      await expectOrder(page);
    });

    test('with a card that the bank asks to approve', async ({ page }) => {
      const checkout = await openPaymentStep(page, product(2));
      await checkout.fillCard(CARDS.asksForApproval);
      await checkout.payButton().click();
      await checkout.approveAtBank();
      await expectOrder(page);
    });

    test('and reloading before the shop answers', async ({ page, playwright, baseURL }) => {
      const checkout = await openPaymentStep(page, product(4));
      await checkout.fillCard(CARDS.accepted);
      // Stripe tells a real shop about the payment; here a request without this browser does it.
      const cookies = await page.context().storageState();
      const stripe = await playwright.request.newContext({
        baseURL,
        storageState: cookies,
        extraHTTPHeaders: previewHeaders,
      });
      const placed = new Promise<void>((resolve) => {
        // The browser gets no answer, as when a phone loses its connection.
        page.route('**/api/checkout/complete', async () => {
          await stripe.post('/api/checkout/complete', { data: {} });
          resolve();
        }, { times: 1 });
      });
      await checkout.payButton().click();
      await placed;
      // Safari may cut the open request first, and then the shop itself moves on.
      await page.evaluate(() => location.assign('/checkout'));
      await expectOrder(page);
      await stripe.dispose();
    });

    test('by bank transfer', async ({ page }) => {
      const checkout = await openPaymentStep(page, product(3));
      await checkout.chooseBankTransfer();
      await checkout.orderButton().click();
      await expectOrder(page);
      await expect(page.locator('dd:visible', { hasText: /^GR\d\d( \d+)+$/ })).toBeVisible();
      await expect(page.locator('dd:visible', { hasText: /^Παραγγελία \d+$/ })).toBeVisible();
    });
  });
});
