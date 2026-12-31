import { type Locator, type Page } from '@playwright/test';
import { toCents } from '../utils/money';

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

  /** The prices shown on the in-stock cards, in cents, in the order they appear. */
  async inStockPricesInCents(): Promise<number[]> {
    await this.inStockProductCards.first().waitFor();
    const texts = await this.inStockProductCards.getByTestId('product-price').allInnerTexts();
    return texts.map(toCents);
  }

  /** Opens the n-th in-stock product on the first page (0 = first). */
  async openInStockProduct(index: number) {
    await this.inStockProductCards.nth(index).click();
  }
}
