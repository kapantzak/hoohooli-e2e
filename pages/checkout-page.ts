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
      email: 'e2e@example.com',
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
    return this.page.getByRole('button', { name: 'Πληρωμή', exact: true });
  }
}
