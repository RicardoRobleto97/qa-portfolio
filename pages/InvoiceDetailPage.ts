import { type Locator, type Page } from '@playwright/test';

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * One invoice at /account/invoices/<id>.
 * The header fields are read-only inputs with data-test attributes.
 * The product table (Quantity | Product | Price | Total) has none, so cells are found by position.
 */
export class InvoiceDetailPage {
  readonly page: Page;
  readonly invoiceNumber: Locator;
  /** Shown as "$ 28.30" (with a space), unlike the cart's "$28.30". */
  readonly total: Locator;
  readonly lines: Locator;

  constructor(page: Page) {
    this.page = page;
    this.invoiceNumber = page.getByTestId('invoice-number');
    this.total = page.getByTestId('total');
    this.lines = page.getByRole('row').filter({ has: page.getByRole('cell') });
  }

  line(productName: string) {
    const row = this.lines.filter({
      has: this.page.getByRole('cell', { name: new RegExp(`^\\s*${escapeRegExp(productName)}\\s*$`) }),
    });
    const cells = row.getByRole('cell');
    return {
      row,
      quantity: cells.nth(0),
      product: cells.nth(1),
      unitPrice: cells.nth(2),
      lineTotal: cells.nth(3),
    };
  }
}
