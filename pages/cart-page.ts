import { BasePage } from './base-page';

export class CartPage extends BasePage {
  heading() {
    return this.page.getByRole('heading', { level: 1, name: 'Το Καλάθι σας' });
  }

  async goToCheckout() {
    await this.page.getByRole('link', { name: 'Ολοκλήρωση Παραγγελίας' }).click();
  }
}
