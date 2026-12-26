import { BasePage } from './base-page';

export class AccountPage extends BasePage {
  // The header link on wide screens; on phones it is in the menu.
  async openFromMenu(name: 'Σύνδεση' | 'Ο λογαριασμός μου') {
    await this.page.getByRole('button', { name: 'Άνοιγμα μενού' }).click();
    await this.page.getByLabel('Μενού πλοήγησης').getByRole('link', { name }).click();
  }

  field(name: string) {
    return this.page.locator(`[name="${name}"]`).first();
  }

  button(name: string) {
    return this.page.getByRole('button', { name, exact: true });
  }

  address(city: string) {
    return this.page.locator('address:visible', { hasText: city });
  }

  async register(email: string, password: string) {
    await this.page.getByRole('link', { name: 'Εγγραφή' }).click();
    await this.field('firstName').fill('Δοκιμή');
    await this.field('lastName').fill('Δοκιμή');
    await this.field('email').fill(email);
    await this.field('password').fill(password);
    await this.button('Εγγραφή').click();
  }

  async logIn(email: string, password: string) {
    await this.field('email').fill(email);
    await this.field('password').fill(password);
    await this.button('Σύνδεση').click();
  }

  // "Τα στοιχεία μου" has a name and a phone too, but comes later in the page.
  async addAddress(city: string, region: string, postalCode: string) {
    await this.button('Νέα διεύθυνση').click();
    await this.field('firstName').fill('Δοκιμή');
    await this.field('lastName').fill('Δοκιμή');
    await this.field('address1').fill('Οδός 1');
    await this.field('city').fill(city);
    await this.field('postalCode').fill(postalCode);
    await this.field('province').selectOption({ label: region });
    await this.field('phone').fill('2410000000');
    await this.button('Αποθήκευση διεύθυνσης').click();
  }
}
