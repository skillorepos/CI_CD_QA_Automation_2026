import type { APIResponse } from '@playwright/test';
import type { ApiClients } from '../../api';
import { bookContract } from '../../api/contracts';
import { expectError, expectStatus } from '../../api/expectStatus';
import { GENRES, type Book } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { invalidBooks } from '../../test-data/cases';
import { buildBook } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

test.describe('Books API', () => {
	test('G1: the catalog lists the 6 documented genres', async ({ guestApi }) => {
		expect(await expectStatus(await guestApi.books.genres(), 200)).toEqual([...GENRES]);
	});

	test('F1 G1: an admin creates a book that can then be fetched from its Location @smoke', async ({ adminApi, guestApi, testBooks }) => {
		const input = buildBook({ genre: 'Kids', price: 9.99, stock: 5 });

		const response = await adminApi.books.create(input);
		const created = await expectStatus<Book>(response, 201);
		testBooks.track(created.id);

		expect(created).toEqual({ ...bookContract, ...input, rating: 0, inStock: true });
		expect(response.headers().location).toBe(`/api/books/${created.id}`);
		expect(await expectStatus(await guestApi.books.get(created.id), 200)).toEqual(created);
	});

	test('F3: setting the stock to 0 marks the book as out of stock', async ({ adminApi, testBooks }) => {
		const book = await testBooks.create({ stock: 3 });

		const updated = await expectStatus<Book>(await adminApi.books.update(book.id, { stock: 0 }), 200);

		expect(updated).toMatchObject({ id: book.id, stock: 0, inStock: false });
	});

	test('F4 G4: a deleted book is gone from the catalog and returns 404', async ({ adminApi, guestApi, testBooks }) => {
		const book = await testBooks.create();

		await expectStatus(await adminApi.books.delete(book.id), 204);

		await expectError(await guestApi.books.get(book.id), 404, MESSAGES.bookNotFound(book.id));
		const results = await expectStatus<Book[]>(await guestApi.books.list({ search: book.title }), 200);
		expect(results).toEqual([]);
	});

	test.describe('F2 G3: creating a book with invalid data is rejected', () => {
		for (const { scenario, input, error } of invalidBooks) {
			test(`rejects ${scenario}`, async ({ adminApi }) => {
				await expectError(await adminApi.books.create({ ...buildBook(), ...input }), 400, error);
			});
		}
	});

	test.describe('F5 G2: only admins can manage books', () => {
		const actions: { name: string; call: (api: ApiClients, bookId: number) => Promise<APIResponse> }[] = [
			{ name: 'create', call: (api) => api.books.create(buildBook()) },
			{ name: 'update', call: (api, bookId) => api.books.update(bookId, { stock: 0 }) },
			{ name: 'delete', call: (api, bookId) => api.books.delete(bookId) },
		];

		for (const { name, call } of actions) {
			test(`a guest gets 401 and a customer gets 403 on ${name}`, async ({ guestApi, customer, testBooks }) => {
				const book = await testBooks.create({ stock: 7 });

				await expectError(await call(guestApi, book.id), 401, MESSAGES.authRequired);
				await expectError(await call(customer.api, book.id), 403, MESSAGES.adminRequired);
				expect(await expectStatus(await guestApi.books.get(book.id), 200)).toEqual(book);
			});
		}
	});

	test('G4: an unknown book returns 404', async ({ guestApi }) => {
		await expectError(await guestApi.books.get(999_999), 404, MESSAGES.bookNotFound(999_999));
	});

	test('G3: an unknown sort option returns 400', async ({ guestApi }) => {
		await expectError(await guestApi.books.list({ sort: 'cheapest' }), 400, /^sort must be one of: title, price-asc/);
	});
});
