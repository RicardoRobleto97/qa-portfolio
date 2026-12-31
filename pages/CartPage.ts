import { type Locator, type Page } from '@playwright/test';

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The cart, which is the first step of /checkout. */
export class CartPage {
  readonly page: Page;
  /** One table row per product in the cart. */
  readonly lines: Locator;
  readonly cartTotal: Locator;

  constructor(page: Page) {
    this.page = page;
    this.lines = page.getByRole('row').filter({ has: page.getByTestId('product-title') });
    this.cartTotal = page.getByTestId('cart-total');
  }

  async goto() {
    await this.page.goto('/checkout');
  }

  /**
   * The row for one product, matched by its exact name,
   * so "Pliers" does not also match "Combination Pliers".
   */
  line(productName: string) {
    const row = this.lines.filter({
      has: this.page.getByTestId('product-title').filter({
        hasText: new RegExp(`^\\s*${escapeRegExp(productName)}\\s*$`),
      }),
    });
    return {
      row,
      title: row.getByTestId('product-title'),
      quantity: row.getByTestId('product-quantity'),
      unitPrice: row.getByTestId('product-price'),
      lineTotal: row.getByTestId('line-price'),
    };
  }

  /** Types a new quantity, leaves the field like a user would, and waits until the server saves it. */
  async setQuantity(productName: string, quantity: number) {
    const saved = this.page.waitForResponse(
      (r) => r.request().method() === 'PUT' && r.url().includes('/product/quantity'),
    );
    const input = this.line(productName).quantity;
    await input.fill(String(quantity));
    await input.press('Tab');
    await saved;
  }
}
