import { test, expect } from '../fixtures/test';
import { CartPage } from '../pages/CartPage';
import { CheckoutPage, type BillingAddress, type CreditCard } from '../pages/CheckoutPage';
import { Header } from '../pages/Header';
import { HomePage } from '../pages/HomePage';
import { InvoiceDetailPage } from '../pages/InvoiceDetailPage';
import { InvoicesPage } from '../pages/InvoicesPage';
import { LoginPage } from '../pages/LoginPage';
import { ProductPage } from '../pages/ProductPage';
import { toCents } from '../utils/money';

// Made-up data only. The postcode lookup fills in street, city and state with generated values.
const ADDRESS: BillingAddress = { country: 'NL', postalCode: '1234AB', houseNumber: '42' };

test.describe('Checkout and payment', () => {
  test('PAY-01 logged-in customer pays by credit card and the order appears in their account', { tag: '@P1' }, async ({ page, customerA }) => {
    const card: CreditCard = {
      number: '1111-2222-3333-4444', // made up, follows the site's 0000-0000-0000-0000 format
      expiry: `12/${new Date().getFullYear() + 1}`, // always in the future
      cvv: '123',
      // Letters only: the site keeps "Check payment" disabled if the holder name contains digits,
      // and customerA.lastName has a unique suffix with digits.
      holderName: 'Ana Tester',
    };

    // Customer A is logged in.
    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(customerA.email, customerA.password);
    await expect(page).toHaveURL('/account');

    // One product in the cart.
    const home = new HomePage(page);
    const product = new ProductPage(page);
    await home.goto();
    await home.openInStockProduct(0);
    const chosen = await product.readProduct();
    await product.addToCart();
    await new Header(page).openCart();

    // Note what the cart shows: this is what the order must match.
    const cart = new CartPage(page);
    await expect(cart.lines).toHaveCount(1);
    const cartLine = cart.line(chosen.name);
    await expect(cartLine.quantity).toHaveValue('1');
    const cartQuantity = await cartLine.quantity.inputValue();
    const cartTotalCents = toCents(await cart.cartTotal.innerText());

    // Address and payment.
    const checkout = new CheckoutPage(page);
    await checkout.proceedToBillingAddress();
    await checkout.enterAddressForLookup(ADDRESS);
    await checkout.proceedToPayment();
    await checkout.payByCreditCard(card);
    await expect(checkout.paymentSuccessMessage).toHaveText('Payment was successful');

    await checkout.confirmOrder();
    await expect(checkout.orderConfirmation).toContainText(/Your invoice number is INV-\d+/);
    const invoiceNumber = await checkout.readInvoiceNumber();

    // The new order is in A's account. A is a brand-new customer, so it must be the only one.
    const invoices = new InvoicesPage(page);
    await invoices.goto();
    await expect(invoices.rows).toHaveCount(1);
    const listed = invoices.row(invoiceNumber);
    await expect(listed.row).toBeVisible();
    // Totals are compared as amounts in cents: the pages format money differently ("$28.30" vs "$ 28.30").
    await expect.poll(async () => toCents(await listed.total.innerText())).toBe(cartTotalCents);

    // Same product, quantity and total as the cart.
    await invoices.openDetails(invoiceNumber);
    const detail = new InvoiceDetailPage(page);
    await expect(detail.invoiceNumber).toHaveValue(invoiceNumber);
    await expect(detail.lines).toHaveCount(1);
    const orderLine = detail.line(chosen.name);
    await expect(orderLine.product).toHaveText(chosen.name);
    await expect(orderLine.quantity).toHaveText(cartQuantity);
    await expect.poll(async () => toCents(await detail.total.inputValue())).toBe(cartTotalCents);
  });
});
