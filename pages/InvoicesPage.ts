import { type Locator, type Page } from '@playwright/test';

/**
 * "My invoices" at /account/invoices: one row per order the logged-in customer placed.
 * Columns: Invoice Number | Billing Address | Invoice Date | Total | Details link.
 * The table has no data-test attributes, so rows and cells are found by role.
 */
export class InvoicesPage {
  readonly page: Page;
  /** Table rows that hold data (the header row has no cells, only column headers). */
  readonly rows: Locator;

  constructor(page: Page) {
    this.page = page;
    this.rows = page.getByRole('row').filter({ has: page.getByRole('cell') });
  }

  async goto() {
    await this.page.goto('/account/invoices');
  }

  row(invoiceNumber: string) {
    const row = this.rows.filter({ has: this.page.getByRole('cell', { name: invoiceNumber, exact: true }) });
    return {
      row,
      total: row.getByRole('cell').nth(3),
      detailsLink: row.getByRole('link', { name: 'Details' }),
    };
  }

  async openDetails(invoiceNumber: string) {
    await this.row(invoiceNumber).detailsLink.click();
  }
}
