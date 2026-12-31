import { test, expect } from '../fixtures/test';
import { LoginPage } from '../pages/LoginPage';

test.describe('Login', () => {
  test('AUTH-01 registered customer logs in and lands on the account page', { tag: '@P1' }, async ({ page, customerA }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(customerA.email, customerA.password);

    await expect(page).toHaveURL('/account');
    await expect(page.getByTestId('page-title')).toHaveText('My account');
    await expect(page.getByTestId('nav-menu')).toHaveText(`${customerA.firstName} ${customerA.lastName}`);
    await expect(page.getByTestId('nav-sign-in')).toBeHidden();
  });
});
