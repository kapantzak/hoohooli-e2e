import { expect } from '@playwright/test';
import { BasePage } from './base-page';

export class CheckoutPage extends BasePage {
  field(name: string) {
    return this.page.locator(`[name="${name}"]`);
  }

  wrongFields() {
    return this.page.locator('[aria-invalid="true"]');
  }

  async fillAddress(region: string, postalCode: string) {
    const values = {
      // Resend's address for tests; a local order sends a real email.
      email: 'delivered@resend.dev',
      'shipping.firstName': 'Δοκιμή',
      'shipping.lastName': 'Δοκιμή',
      'shipping.address1': 'Οδός 1',
      'shipping.city': 'Πόλη',
      'shipping.postalCode': postalCode,
      'shipping.phone': '2310000000',
    };
    for (const [name, value] of Object.entries(values)) {
      await this.field(name).fill(value);
    }
    await this.field('shipping.province').selectOption({ label: region });
  }

  async submitAddress() {
    await this.page.getByRole('button', { name: 'Συνέχεια', exact: true }).click();
  }

  async changeAddress() {
    await this.page.getByRole('button', { name: 'Αλλαγή' }).click();
  }

  courier(price: string) {
    return this.page.getByRole('radio', { name: `Courier ${price}` });
  }

  payButton() {
    return this.page.getByRole('button', { name: /^Πληρωμή €/ });
  }

  /** What went wrong with the payment. */
  message() {
    return this.page.getByRole('alert').filter({ hasText: /\S/ });
  }

  chooseBankTransfer() {
    return this.page.getByRole('radio', { name: 'Τραπεζική κατάθεση' }).check();
  }

  orderButton() {
    return this.page.getByRole('button', { name: 'Παραγγελία με υποχρέωση πληρωμής' });
  }

  /** Stripe's form is in a frame without a stable name. */
  private async inStripeFrames(selector: string) {
    let found = this.page.locator(selector);
    await expect(async () => {
      for (const frame of this.page.frames().slice(1)) {
        const candidate = frame.locator(selector);
        if (await candidate.isVisible()) {
          found = candidate;
          return;
        }
      }
      throw new Error(`Stripe does not show ${selector}`);
    }).toPass({ timeout: 25_000 });
    return found;
  }

  async fillCard(number: string) {
    await (await this.inStripeFrames('input[name="number"]')).fill(number);
    await (await this.inStripeFrames('input[name="expiry"]')).fill('1234');
    await (await this.inStripeFrames('input[name="cvc"]')).fill('123');
  }

  /** Stripe's stand-in for the page of a bank (3-D Secure). */
  async approveAtBank() {
    const approve = await this.inStripeFrames('#test-source-authorize-3ds');
    // Its button can be seen before it works.
    await this.page.waitForTimeout(2_000);
    await approve.click();
  }
}
