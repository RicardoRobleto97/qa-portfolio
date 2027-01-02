import { test, expect, API_URL, apiLogin, apiToken } from '../fixtures/test';
import { LoginPage } from '../pages/LoginPage';

test.describe('Security', () => {
  test('SEC-01 the order list cannot be read without logging in', { tag: '@P1' }, async ({ request }) => {
    // Orders are called invoices in this API. No Authorization header is sent.
    const response = await request.get(`${API_URL}/invoices`, {
      headers: { Accept: 'application/json' },
    });

    expect(response.status()).toBe(401);
    // The whole body must be the error message and nothing else: no orders, no customer data.
    expect(await response.json()).toEqual({ message: 'Unauthorized' });
  });

  test('SEC-02 a regular customer cannot open the admin dashboard', { tag: '@P1' }, async ({ page, customerB }) => {
    // Any admin report data that reaches B's browser counts as a leak, even if it is never drawn on screen.
    const leakedAdminData: string[] = [];
    page.on('response', (response) => {
      if (response.url().startsWith(`${API_URL}/reports`) && response.ok()) {
        leakedAdminData.push(`${response.status()} ${response.url()}`);
      }
    });

    const loginPage = new LoginPage(page);
    await loginPage.goto();
    await loginPage.login(customerB.email, customerB.password);
    await expect(page).toHaveURL('/account');

    // B types the admin URL directly.
    await page.goto('/admin/dashboard');

    // B is sent away from the admin area (today the site redirects to /auth/login).
    await expect(page).not.toHaveURL(/\/admin/);
    // B is still logged in as B, not as an admin.
    const userMenu = page.getByTestId('nav-menu');
    await expect(userMenu).toHaveText(`${customerB.firstName} ${customerB.lastName}`);

    // Open B's menu and wait for B's own items, so "no admin items" is checked on a fully drawn menu.
    await userMenu.click();
    await expect(page.getByTestId('nav-my-account')).toBeVisible();
    await expect(page.locator('[data-test^="nav-admin-"]')).toHaveCount(0);

    expect(leakedAdminData, 'admin report data was sent to a regular customer').toEqual([]);
  });

  test('SEC-03 a regular customer cannot delete another customer through the API', { tag: '@P1' }, async ({ request, customerA, customerB }) => {
    const tokenB = await apiToken(request, customerB);

    // Make sure B's token really works. Otherwise a 401 below could come from a broken token
    // instead of a permission check, and the test would pass for the wrong reason.
    const me = await request.get(`${API_URL}/users/me`, {
      headers: { Authorization: `Bearer ${tokenB}`, Accept: 'application/json' },
    });
    expect(me.status(), 'customer B token must be valid').toBe(200);
    expect((await me.json()).id).toBe(customerB.id);

    // Admin-only request: delete customer A (created by this test, never any other account).
    const deleteResponse = await request.delete(`${API_URL}/users/${customerA.id}`, {
      headers: { Authorization: `Bearer ${tokenB}`, Accept: 'application/json' },
    });
    expect([401, 403]).toContain(deleteResponse.status());

    // Customer A still exists and can still log in.
    const loginA = await apiLogin(request, customerA);
    expect(loginA.status(), 'customer A must still be able to log in').toBe(200);
  });
});
