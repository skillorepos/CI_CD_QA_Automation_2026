// Custom fixtures. Tests import { test, expect } from here and ask only for what they need.
//
//   guestApi       API clients without a token
//   adminApi       API clients logged in as the demo admin (own token per test)
//   customer       a NEW customer for this test, registered and logged in through the API
//   newCustomer()  creates extra customers (e.g. "one customer cannot see another one's order")
//   testBooks      creates books through the admin API and deletes them after the test
//   customerPage   the browser page, already logged in as `customer`
//   adminPage      the browser page, already logged in as the admin
//
// Isolation rules:
// - Never use the seeded customer or seeded books for cart, order or stock checks.
// - Every book a test buys is created by that test with a unique title, a known price and stock.
// - The API cannot delete users or orders, so they stay in memory until the server restarts.
import { test as base, expect, type APIRequestContext, type Page } from '@playwright/test';
import { createApi, type ApiClients } from '../api';
import { expectStatus } from '../api/expectStatus';
import type { Book, BookInput, LoginResponse, RegisterInput, User } from '../api/types';
import { buildBook, buildCustomer } from '../test-data/factories';
import { ADMIN, SESSION_STORAGE_KEYS } from '../test-data/users';

export interface Session {
	token: string;
	user: User;
	api: ApiClients;
}

export interface Customer extends Session {
	credentials: RegisterInput;
}

export interface TestBooks {
	create(overrides?: Partial<BookInput>): Promise<Book>;
	// For books created outside the fixture (e.g. through the admin UI), so they are cleaned up too.
	track(id: number): void;
}

type Fixtures = {
	guestApi: ApiClients;
	adminSession: Session;
	adminApi: ApiClients;
	newCustomer: (overrides?: Partial<RegisterInput>) => Promise<Customer>;
	customer: Customer;
	testBooks: TestBooks;
	customerPage: Page;
	adminPage: Page;
};

async function logIn(request: APIRequestContext, email: string, password: string): Promise<Session> {
	const { token, user } = await expectStatus<LoginResponse>(await createApi(request).auth.login({ email, password }), 200);
	return { token, user, api: createApi(request, token) };
}

// Same thing the login page does: put the token and the user into localStorage.
// /api/health is a cheap same-origin URL, so no app page has to load before the session exists.
async function logInBrowser(page: Page, session: Session): Promise<Page> {
	await page.goto('/api/health');
	await page.evaluate(
		({ keys, token, user }) => {
			localStorage.setItem(keys.token, token);
			localStorage.setItem(keys.user, JSON.stringify(user));
		},
		{ keys: SESSION_STORAGE_KEYS, token: session.token, user: session.user },
	);
	return page;
}

// Logging out is the cleanup for a session. 401 means the test already logged out.
async function logOut(session: Session): Promise<void> {
	const status = (await session.api.auth.logout()).status();
	expect([204, 401], `Logout during cleanup returned ${status}`).toContain(status);
}

export const test = base.extend<Fixtures>({
	guestApi: async ({ request }, use) => {
		await use(createApi(request));
	},

	adminSession: async ({ request }, use) => {
		const session = await logIn(request, ADMIN.email, ADMIN.password);
		await use(session);
		await logOut(session);
	},

	adminApi: async ({ adminSession }, use) => {
		await use(adminSession.api);
	},

	newCustomer: async ({ request }, use) => {
		const sessions: Session[] = [];
		await use(async (overrides = {}) => {
			const credentials = buildCustomer(overrides);
			await expectStatus(await createApi(request).auth.register(credentials), 201);
			const session = await logIn(request, credentials.email, credentials.password);
			sessions.push(session);
			return { ...session, credentials };
		});
		for (const session of sessions) await logOut(session);
	},

	customer: async ({ newCustomer }, use) => {
		await use(await newCustomer());
	},

	testBooks: async ({ adminApi }, use) => {
		const ids = new Set<number>();
		await use({
			async create(overrides = {}) {
				const book = await expectStatus<Book>(await adminApi.books.create(buildBook(overrides)), 201);
				ids.add(book.id);
				return book;
			},
			track(id) {
				ids.add(id);
			},
		});
		// Cleanup must not hide problems: 204 = deleted now, 404 = the test deleted it itself.
		const failures: string[] = [];
		for (const id of ids) {
			const status = (await adminApi.books.delete(id)).status();
			if (status !== 204 && status !== 404) failures.push(`book ${id}: ${status}`);
		}
		expect(failures, 'Test books that could not be deleted').toEqual([]);
	},

	customerPage: async ({ page, customer }, use) => {
		await use(await logInBrowser(page, customer));
	},

	adminPage: async ({ page, adminSession }, use) => {
		await use(await logInBrowser(page, adminSession));
	},
});

export { expect };
