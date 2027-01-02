import { randomUUID } from 'node:crypto';
import { test as base, expect, type APIRequestContext } from '@playwright/test';

/**
 * The REST API lives on a different host from the web UI (see playwright.config.ts baseURL).
 * Set API_URL together with BASE_URL, so both point to the same copy of the store.
 */
export const API_URL = process.env.API_URL ?? 'https://api.practicesoftwaretesting.com';

export type Customer = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  password: string;
};

/** Registers a brand-new customer through the API with a unique email and password. */
async function registerCustomer(request: APIRequestContext, firstName: string, emailPrefix: string): Promise<Customer> {
  const unique = randomUUID().slice(0, 8);
  const lastName = `Test${unique}`;
  const email = `${emailPrefix}.${unique}@example.com`;
  // The API requires upper case, lower case, a number and a symbol (min 8 chars).
  const password = `Qa!${randomUUID()}X`;

  const response = await request.post(`${API_URL}/users/register`, {
    data: { first_name: firstName, last_name: lastName, email, password },
  });
  // Setup check, not a test result: if registration fails, the test cannot run at all.
  expect(response.status(), `Registering ${email} failed: ${await response.text()}`).toBe(201);
  const body = await response.json();

  return { id: body.id, firstName, lastName, email, password };
}

/** Logs a customer in through the API and returns the response, so callers can check the status. */
export async function apiLogin(request: APIRequestContext, customer: Customer) {
  return request.post(`${API_URL}/users/login`, {
    data: { email: customer.email, password: customer.password },
  });
}

/** Logs a customer in through the API and returns their access token. */
export async function apiToken(request: APIRequestContext, customer: Customer): Promise<string> {
  const response = await apiLogin(request, customer);
  expect(response.status(), `API login for ${customer.email} failed: ${await response.text()}`).toBe(200);
  return (await response.json()).access_token;
}

type Fixtures = {
  /** A brand-new customer registered through the API, unique to this test. Owns the data. */
  customerA: Customer;
  /** A second brand-new customer, unique to this test. Tries to reach customer A's data. */
  customerB: Customer;
};

export const test = base.extend<Fixtures>({
  customerA: async ({ request }, use) => {
    await use(await registerCustomer(request, 'Ana', 'customer-a'));
  },
  customerB: async ({ request }, use) => {
    await use(await registerCustomer(request, 'Ben', 'customer-b'));
  },
});

export { expect };
