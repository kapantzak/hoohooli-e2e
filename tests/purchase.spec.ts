import { Page } from '@playwright/test';
import { CartPage } from '../pages/cart-page';
import { CheckoutPage } from '../pages/checkout-page';
import { HomePage } from '../pages/home-page';
import { ProductPage } from '../pages/product-page';
import { test, expect } from './fixtures';

// A product with two colours. Change it if the product is withdrawn.
const PRODUCT = 'panaki-frontidas-garden-of-rose';

const SCREENS = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1280, height: 900 },
};

async function expectNoSidewaysScrolling(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(extra).toBeLessThanOrEqual(0);
}

test('keeps both products when a new shopper adds two quickly', async ({ page }) => {
  await page.goto('/products');
  await new HomePage(page).rejectCookies();

  // Clicked together: the second must not wait for the first one's answer.
  const buttons = page.getByRole('button', { name: 'Γρήγορη Προσθήκη' });
  await expect(buttons.nth(1)).toBeAttached();
  await buttons.evaluateAll((all) => all.slice(0, 2).forEach((button) => (button as HTMLElement).click()));

  const cartLink = page.getByRole('link', { name: 'Καλάθι αγορών' });
  await expect(cartLink).toContainText('2');
  await page.reload();
  await expect(cartLink).toContainText('2');
});

for (const [screen, viewport] of Object.entries(SCREENS)) {
  test.describe(`Buying on a ${screen}`, () => {
    test.use({ viewport });

    test('goes from the product list to the payment step', async ({ page }) => {
      const product = new ProductPage(page);
      const cart = new CartPage(page);
      const checkout = new CheckoutPage(page);

      await page.goto('/products');
      await new HomePage(page).rejectCookies();
      expect(await page.locator('main a[href^="/products/"]').count()).toBeGreaterThan(10);
      await expectNoSidewaysScrolling(page);

      await product.goto(PRODUCT);
      await expect(product.chooseFirstButton()).toBeDisabled();
      await product.chooseColour('Ροζ');
      await expect(product.selectedColour()).toHaveCount(1);
      await expectNoSidewaysScrolling(page);
      await product.buyNow();

      await expect(page).toHaveURL('/cart');
      await expect(cart.heading()).toBeVisible();
      await expect(page.getByText('Ροζ', { exact: true })).toBeVisible();
      await expectNoSidewaysScrolling(page);
      await cart.goToCheckout();

      await checkout.submitAddress();
      await expect(checkout.field('email')).toBeFocused();
      await expect(checkout.wrongFields()).toHaveCount(8);
      await expectNoSidewaysScrolling(page);

      await checkout.fillAddress('Θεσσαλία', '41221');
      await checkout.submitAddress();
      await expect(checkout.courier('€5.00')).toBeChecked();

      await checkout.changeAddress();
      await checkout.fillAddress('Κρήτη', '71201');
      await checkout.submitAddress();
      await expect(checkout.courier('€7.00')).toBeChecked();
      await expect(checkout.payButton()).toBeEnabled({ timeout: 20_000 });
      await expectNoSidewaysScrolling(page);
    });
  });
}
