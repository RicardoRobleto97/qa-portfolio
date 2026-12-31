import { type Locator, type Page } from '@playwright/test';
import { toCents } from '../utils/money';

/** A product detail page at /product/<id>. */
export class ProductPage {
  readonly page: Page;
  readonly name: Locator;
  readonly unitPrice: Locator;
  readonly addToCartButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.name = page.getByTestId('product-name');
    this.unitPrice = page.getByTestId('unit-price');
    this.addToCartButton = page.getByTestId('add-to-cart');
  }

  /** Reads what the customer sees: the product name and its unit price in cents. */
  async readProduct(): Promise<{ name: string; unitPriceCents: number }> {
    await this.unitPrice.waitFor();
    const name = (await this.name.innerText()).trim();
    const unitPriceCents = toCents(await this.unitPrice.innerText());
    return { name, unitPriceCents };
  }

  /** Clicks "Add to cart" and waits until the server has stored the item. */
  async addToCart() {
    const saved = this.page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/carts\/[^/]+$/.test(r.url()),
    );
    await this.addToCartButton.click();
    await saved;
  }
}
