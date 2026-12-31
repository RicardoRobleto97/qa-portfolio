import { test, expect } from '../fixtures/test';
import { CartPage } from '../pages/CartPage';
import { Header } from '../pages/Header';
import { HomePage } from '../pages/HomePage';
import { ProductPage } from '../pages/ProductPage';
import { formatUsd } from '../utils/money';

// Guest carts: each test runs in a fresh browser context, so each test gets its own empty cart.
test.describe('Cart', () => {
  let home: HomePage;
  let product: ProductPage;
  let cart: CartPage;
  let header: Header;

  test.beforeEach(async ({ page }) => {
    home = new HomePage(page);
    product = new ProductPage(page);
    cart = new CartPage(page);
    header = new Header(page);
    await home.goto();
  });

  test('CART-01 adding one in-stock product puts it in the cart with the same name and price', { tag: '@P1' }, async () => {
    await home.openInStockProduct(0);
    const chosen = await product.readProduct();

    await product.addToCart();
    await expect(header.cartQuantity).toHaveText('1');

    await header.openCart();
    await expect(cart.lines).toHaveCount(1);
    const line = cart.line(chosen.name);
    await expect(line.title).toHaveText(chosen.name);
    await expect(line.unitPrice).toHaveText(formatUsd(chosen.unitPriceCents));
    await expect(line.quantity).toHaveValue('1');
  });

  test('CART-02 the cart keeps its product after a page reload', { tag: '@P1' }, async ({ page }) => {
    await home.openInStockProduct(0);
    const chosen = await product.readProduct();
    await product.addToCart();

    await page.reload();
    // The site hides the cart icon when the cart is empty, so check the badge first for a clear failure.
    await expect(header.cartQuantity).toHaveText("1");
    await header.openCart();

    await expect(cart.lines).toHaveCount(1);
    const line = cart.line(chosen.name);
    await expect(line.title).toHaveText(chosen.name);
    await expect(line.quantity).toHaveValue('1');
    await expect(line.unitPrice).toHaveText(formatUsd(chosen.unitPriceCents));
  });

  test('CART-03 changing a quantity updates its line total and the cart total', { tag: '@P1' }, async () => {
    await home.openInStockProduct(0);
    const first = await product.readProduct();
    await product.addToCart();

    // The plan needs two products with different prices, otherwise a mixed-up line total
    // would go unnoticed. Take the next in-stock product whose price differs from the first.
    await home.goto();
    const prices = await home.inStockPricesInCents();
    const secondIndex = prices.findIndex((price, i) => i > 0 && price !== first.unitPriceCents);
    expect(
      secondIndex,
      `No in-stock product on the first page has a price different from ${first.name} (${formatUsd(first.unitPriceCents)})`,
    ).not.toBe(-1);

    await home.openInStockProduct(secondIndex);
    const second = await product.readProduct();
    await product.addToCart();
    // Guards against the card price and the product page price disagreeing.
    expect(second.unitPriceCents, `${second.name} should cost something other than ${first.name}`).not.toBe(first.unitPriceCents);

    await header.openCart();
    await expect(cart.lines).toHaveCount(2);
    await cart.setQuantity(first.name, 3);

    const firstLine = cart.line(first.name);
    const secondLine = cart.line(second.name);
    const expectedFirstTotal = first.unitPriceCents * 3;
    const expectedSecondTotal = second.unitPriceCents;

    await expect(firstLine.quantity).toHaveValue('3');
    await expect(firstLine.lineTotal).toHaveText(formatUsd(expectedFirstTotal));
    await expect(secondLine.quantity).toHaveValue('1');
    await expect(secondLine.lineTotal).toHaveText(formatUsd(expectedSecondTotal));
    await expect(cart.cartTotal).toHaveText(formatUsd(expectedFirstTotal + expectedSecondTotal));
  });
});
