import { randomUUID } from 'node:crypto';
import { test as base, expect } from '@playwright/test';

/** The REST API lives on a different host from the web UI (see playwright.config.ts baseURL). */
export const API_URL = 'https://api.practicesoftwaretesting.com';

export type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

type Fixtures = {
  /** A brand-new customer registered through the API, unique to this test. */
  customerA: Customer;
};

export const test = base.extend<Fixtures>({
  customerA: async ({ request }, use) => {
    const unique = randomUUID().slice(0, 8);
    const firstName = 'Ana';
    const lastName = `Test${unique}`;
    const email = `customer-a.${unique}@example.com`;
    // The API requires upper case, lower case, a number and a symbol (min 8 chars).
    const password = `Qa!${randomUUID()}X`;

    const response = await request.post(`${API_URL}/users/register`, {
      data: { first_name: firstName, last_name: lastName, email, password },
    });
    // Setup check, not a test result: if registration fails, the test cannot run at all.
    expect(response.status(), `Registering ${email} failed: ${await response.text()}`).toBe(201);
    const body = await response.json();

    await use({ id: body.id, firstName, lastName, email, password });
  },
});

export { expect };
