import { expectStatus } from '../../api/expectStatus';
import { expect, test } from '../../fixtures/test';
import { LoginPage, RegisterPage } from '../../pages/AuthPages';
import { CartPage } from '../../pages/CartPages';
import { invalidRegistrations } from '../../test-data/cases';
import { buildCustomer } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';
import { SESSION_STORAGE_KEYS } from '../../test-data/users';

test.describe('Accounts and access', () => {
	test('A1: a new visitor registers, logs in and is greeted by name @smoke', async ({ page }) => {
		const registerPage = new RegisterPage(page);
		const loginPage = new LoginPage(page);
		const visitor = buildCustomer();

		await registerPage.open();
		await registerPage.register(visitor);

		await expect(page).toHaveURL('/login?registered=1');
		await expect(loginPage.message).toHaveText(MESSAGES.accountCreated);

		await loginPage.logIn(visitor);

		// The catalog adds its (empty) filters to the URL after loading, so only the path is stable.
		await expect(page).toHaveURL((url) => url.pathname === '/');
		await expect(loginPage.currentUser).toHaveText(`Hello, ${visitor.name}`);
	});

	test.describe('A2: registration explains why the input is invalid', () => {
		for (const { scenario, input, error } of invalidRegistrations) {
			test(`shows an error for ${scenario}`, async ({ page }) => {
				const registerPage = new RegisterPage(page);

				await registerPage.open();
				await registerPage.register(buildCustomer(input));

				await expect(registerPage.message).toHaveText(error);
				await expect(registerPage.message).toHaveClass(/error/);
				await expect(page).toHaveURL('/register');
			});
		}
	});

	test('A3: an email that is already registered cannot be used again', async ({ page, customer }) => {
		const registerPage = new RegisterPage(page);

		await registerPage.open();
		await registerPage.register(buildCustomer({ email: customer.credentials.email }));

		await expect(registerPage.message).toHaveText(MESSAGES.emailTaken);
		await expect(page).toHaveURL('/register');
	});

	test('A4: wrong credentials do not log the user in', async ({ page, customer }) => {
		const loginPage = new LoginPage(page);

		await loginPage.open();
		await loginPage.logIn({ email: customer.credentials.email, password: 'Wrong123!' });

		await expect(loginPage.message).toHaveText(MESSAGES.invalidCredentials);
		await expect(page).toHaveURL('/login');
		await expect(loginPage.loginLink).toBeVisible();
		expect(await page.evaluate((key) => localStorage.getItem(key), SESSION_STORAGE_KEYS.token)).toBeNull();
	});

	test('A5: after logging out the orders page asks for a login and the old token stops working', async ({ customerPage, customer }) => {
		const cartPage = new CartPage(customerPage);
		await cartPage.open();
		await expect(cartPage.currentUser).toHaveText(`Hello, ${customer.user.name}`);

		await cartPage.logOut();

		await expect(customerPage).toHaveURL('/login?loggedOut=1');
		await expect(cartPage.message).toHaveText(MESSAGES.loggedOut);

		await customerPage.goto('/orders');
		await expect(customerPage).toHaveURL(`/login?returnTo=${encodeURIComponent('/orders')}`);
		await expectStatus(await customer.api.auth.me(), 401);
	});

	test('A6: a guest is sent to log in and then lands on the page they wanted', async ({ page, customer }) => {
		const loginPage = new LoginPage(page);
		const cartPage = new CartPage(page);

		await page.goto('/cart');
		await expect(page).toHaveURL(`/login?returnTo=${encodeURIComponent('/cart')}`);

		await loginPage.logIn(customer.credentials);

		await expect(page).toHaveURL('/cart');
		await expect(cartPage.emptyCart).toBeVisible();
	});
});
