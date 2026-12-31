import { type Locator, type Page } from '@playwright/test';

/** The navigation bar shown on every page. */
export class Header {
  readonly cartLink: Locator;
  /** The red badge on the cart icon with the number of units in the cart. */
  readonly cartQuantity: Locator;

  constructor(page: Page) {
    this.cartLink = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  async openCart() {
    await this.cartLink.click();
  }
}
