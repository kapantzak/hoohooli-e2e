import { BasePage } from './base-page';

export class ProductPage extends BasePage {
  async goto(slug: string) {
    await super.goto(`/products/${slug}`);
  }

  chooseFirstButton() {
    return this.page.getByRole('button', { name: 'Κάντε μια επιλογή' }).first();
  }

  // The radio button itself is hidden behind its label. While the page loads,
  // Next.js can hold a second, hidden copy of it.
  async chooseColour(name: string) {
    await this.page.locator('label:visible', { hasText: name }).click();
  }

  selectedColour() {
    return this.page.locator('input[type="radio"]:checked');
  }

  async buyNow() {
    await this.page.getByRole('button', { name: 'Αγορά Τώρα' }).click();
  }
}
