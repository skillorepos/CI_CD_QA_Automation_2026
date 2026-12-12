import { createApi } from '../../api';
import { userContract } from '../../api/contracts';
import { expectError, expectStatus } from '../../api/expectStatus';
import type { LoginResponse, User } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { invalidRegistrations } from '../../test-data/cases';
import { buildCustomer } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

test.describe('Accounts API', () => {
	test('A1 G1 G5: a registered customer can log in and fetch the profile, and no password is returned @smoke', async ({ guestApi, request }) => {
		const credentials = buildCustomer();

		const registered = await expectStatus<User>(await guestApi.auth.register(credentials), 201);
		expect(registered).toEqual({ ...userContract, name: credentials.name, email: credentials.email, role: 'customer' });

		const login = await expectStatus<LoginResponse>(await guestApi.auth.login(credentials), 200);
		expect(login).toEqual({ token: expect.any(String), user: registered });

		const profile = await expectStatus<User>(await createApi(request, login.token).auth.me(), 200);
		expect(profile).toEqual(registered);
		expect(JSON.stringify([registered, login, profile])).not.toContain(credentials.password);
	});

	test('A3 G3: an email that is already registered cannot be used again, whatever its letter case', async ({ guestApi, customer }) => {
		const duplicate = buildCustomer({ email: customer.credentials.email.toUpperCase() });

		await expectError(await guestApi.auth.register(duplicate), 409, MESSAGES.emailTaken);
	});

	test.describe('A2 G3: registration rejects invalid input', () => {
		for (const { scenario, input, error } of invalidRegistrations) {
			test(`rejects ${scenario}`, async ({ guestApi }) => {
				await expectError(await guestApi.auth.register(buildCustomer(input)), 400, error);
			});
		}
	});

	test('A4: a wrong password returns 401 and no token', async ({ guestApi, customer }) => {
		const response = await guestApi.auth.login({ email: customer.credentials.email, password: 'Wrong123!' });

		await expectError(response, 401, MESSAGES.invalidCredentials);
	});

	test('A5: after logout the old token no longer works', async ({ customer }) => {
		await expectStatus(await customer.api.auth.me(), 200);

		await expectStatus(await customer.api.auth.logout(), 204);

		await expectError(await customer.api.auth.me(), 401, MESSAGES.authRequired);
		await expectError(await customer.api.cart.get(), 401, MESSAGES.authRequired);
	});

	test('G3: a body that is not a JSON object returns 400', async ({ request }) => {
		const response = await request.post('/api/auth/login', { data: '["not", "an", "object"]', headers: { 'Content-Type': 'application/json' } });

		await expectError(response, 400, 'Body must be a JSON object');
	});
});
