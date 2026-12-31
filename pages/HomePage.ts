import { type Locator, type Page } from '@playwright/test';

/** The product list at /. */
export class HomePage {
  readonly page: Page;
  /** Every product card. Each card is a link with data-test="product-<id>". */
  readonly productCards: Locator;
  /** Cards without the "Out of stock" label. */
  readonly inStockProductCards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.productCards = page.locator('a[data-test^="product-"]');
    this.inStockProductCards = this.productCards.filter({ hasNot: page.getByTestId('out-of-stock') });
  }

  async goto() {
    await this.page.goto('/');
  }

  /** Opens the n-th in-stock product on the first page (0 = first). */
  async openInStockProduct(index: number) {
    await this.inStockProductCards.nth(index).click();
  }
}
