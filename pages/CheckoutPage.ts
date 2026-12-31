import { type Locator, type Page } from '@playwright/test';

export type BillingAddress = {
  /** Country code as used by the country dropdown, e.g. 'NL'. */
  country: string;
  postalCode: string;
  houseNumber: string;
};

export type CreditCard = {
  /** Format required by the site: 0000-0000-0000-0000 */
  number: string;
  /** Format required by the site: MM/YYYY */
  expiry: string;
  cvv: string;
  holderName: string;
};

/**
 * The checkout steps after the cart, all under /checkout:
 * 2 Sign in -> 3 Billing address -> 4 Payment -> order confirmation.
 */
export class CheckoutPage {
  readonly page: Page;
  readonly proceedFromCartButton: Locator;
  readonly proceedFromSignInButton: Locator;
  /** "Hello <name>, you are already logged in." The name is empty until the customer profile has loaded. */
  readonly signedInGreetingWithName: Locator;

  // Billing address step
  readonly countrySelect: Locator;
  readonly postalCodeInput: Locator;
  readonly houseNumberInput: Locator;
  readonly streetInput: Locator;
  readonly cityInput: Locator;
  readonly stateInput: Locator;
  readonly proceedFromAddressButton: Locator;

  // Payment step
  readonly paymentMethodSelect: Locator;
  readonly cardNumberInput: Locator;
  readonly cardExpiryInput: Locator;
  readonly cardCvvInput: Locator;
  readonly cardHolderInput: Locator;
  /** The same button reads "Check payment" first and "Confirm" after the payment is accepted. */
  readonly checkPaymentButton: Locator;
  readonly confirmButton: Locator;
  readonly paymentSuccessMessage: Locator;

  // Order confirmation (this text has no data-test attribute)
  readonly orderConfirmation: Locator;

  constructor(page: Page) {
    this.page = page;
    this.proceedFromCartButton = page.getByTestId('proceed-1');
    this.proceedFromSignInButton = page.getByTestId('proceed-2');
    this.signedInGreetingWithName = page.getByText(/Hello \S[^,]*, you are already logged in/);

    this.countrySelect = page.getByTestId('country');
    this.postalCodeInput = page.getByTestId('postal_code');
    this.houseNumberInput = page.getByTestId('house_number');
    this.streetInput = page.getByTestId('street');
    this.cityInput = page.getByTestId('city');
    this.stateInput = page.getByTestId('state');
    this.proceedFromAddressButton = page.getByTestId('proceed-3');

    this.paymentMethodSelect = page.getByTestId('payment-method');
    this.cardNumberInput = page.getByTestId('credit_card_number');
    this.cardExpiryInput = page.getByTestId('expiration_date');
    this.cardCvvInput = page.getByTestId('cvv');
    this.cardHolderInput = page.getByTestId('card_holder_name');
    this.checkPaymentButton = page.getByTestId('finish').filter({ hasText: 'Check payment' });
    this.confirmButton = page.getByTestId('finish').filter({ hasText: 'Confirm' });
    this.paymentSuccessMessage = page.getByTestId('payment-success-message');

    this.orderConfirmation = page.getByText(/Thanks for your order!/);
  }

  /**
   * From the cart, through the "already signed in" step, to the billing address form.
   * Waits for the greeting to show the customer's name first: when the profile request (GET /users/me)
   * answers late, the site resets the address form to the saved address and wipes what was typed.
   * The name in the greeting is the visible sign that the profile has arrived.
   */
  async proceedToBillingAddress() {
    await this.proceedFromCartButton.click();
    await this.signedInGreetingWithName.waitFor();
    await this.proceedFromSignInButton.click();
  }

  /**
   * Enters country, postal code and house number. The site's postcode lookup then fills in
   * street, city and state, and the server only accepts an address that matches that lookup.
   */
  async enterAddressForLookup(address: BillingAddress) {
    await this.countrySelect.selectOption(address.country);
    await this.postalCodeInput.fill(address.postalCode);
    await this.houseNumberInput.fill(address.houseNumber);
  }

  /** The button stays disabled until the address is complete; click() waits until it is enabled. */
  async proceedToPayment() {
    await this.proceedFromAddressButton.click();
  }

  async payByCreditCard(card: CreditCard) {
    await this.paymentMethodSelect.selectOption('credit-card');
    await this.cardNumberInput.fill(card.number);
    await this.cardExpiryInput.fill(card.expiry);
    await this.cardCvvInput.fill(card.cvv);
    await this.cardHolderInput.fill(card.holderName);
    await this.checkPaymentButton.click();
  }

  /** Clicks "Confirm" and waits until the server has answered the order request. */
  async confirmOrder() {
    const orderPlaced = this.page.waitForResponse(
      (r) => r.request().method() === 'POST' && /\/invoices$/.test(r.url()),
    );
    await this.confirmButton.click();
    await orderPlaced;
  }

  /** Reads the invoice number from "Thanks for your order! Your invoice number is INV-...". */
  async readInvoiceNumber(): Promise<string> {
    const text = await this.orderConfirmation.innerText();
    const match = text.match(/INV-\d+/);
    if (!match) throw new Error(`No invoice number in "${text}"`);
    return match[0];
  }
}
