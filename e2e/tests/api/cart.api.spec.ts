import { cartContract, lineItemContract } from '../../api/contracts';
import { expectError, expectStatus } from '../../api/expectStatus';
import type { Cart } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { MESSAGES } from '../../test-data/messages';

test.describe('Cart API', () => {
	test('C1 G1: adding the same book twice increases its quantity @smoke', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ price: 12.5, stock: 10 });

		await expectStatus(await customer.api.cart.add(book.id, 1), 201);
		const cart = await expectStatus<Cart>(await customer.api.cart.add(book.id, 2), 201);

		expect(cart).toEqual({ ...cartContract, items: [{ ...lineItemContract, bookId: book.id, title: book.title, price: 12.5, quantity: 3, lineTotal: 37.5 }] });
		expect(cart).toMatchObject({ itemCount: 3, subtotal: 37.5, shipping: 4.99, total: 42.49 });
	});

	test('C2: changing a quantity updates the line total and the totals', async ({ customer, testBooks }) => {
		const book = await testBooks.create({ price: 7.25, stock: 10 });
		await expectStatus(await customer.api.cart.add(book.id, 1), 201);

		const cart = await expectStatus<Cart>(await customer.api.cart.update(book.id, 4), 200);

		expect(cart.items).toEqual([expect.objectContaining({ bookId: book.id, quantity: 4, lineTotal: 29 })]);
		expect(cart).toMatchObject({ itemCount: 4, subtotal: 29, shipping: 4.99, total: 33.99 });
	});

	test('C3: removing the last book leaves an empty cart without shipping', async ({ customer, testBooks }) => {
		const book = await testBooks.create();
		await expectStatus(await customer.api.cart.add(book.id, 2), 201);

		const cart = await expectStatus<Cart>(await customer.api.cart.remove(book.id), 200);

		expect(cart).toEqual({ items: [], itemCount: 0, subtotal: 0, discountPercent: 0, discount: 0, shipping: 0, total: 0 });
	});

	test.describe('C4: quantity limits', () => {
		test('cannot add more copies than are in stock', async ({ customer, testBooks }) => {
			const book = await testBooks.create({ stock: 3 });
			await expectStatus(await customer.api.cart.add(book.id, 2), 201);

			await expectError(await customer.api.cart.add(book.id, 2), 409, MESSAGES.onlyLeft(3, book.title));
			expect((await expectStatus<Cart>(await customer.api.cart.get(), 200)).itemCount).toBe(2);
		});

		test('cannot add an out-of-stock book', async ({ customer, testBooks }) => {
			const book = await testBooks.create({ stock: 0 });

			await expectError(await customer.api.cart.add(book.id, 1), 409, MESSAGES.outOfStock(book.title));
		});

		for (const quantity of [0, 11, 1.5, '2']) {
			test(`rejects the quantity ${JSON.stringify(quantity)}`, async ({ customer, testBooks }) => {
				const book = await testBooks.create({ stock: 50 });

				await expectError(await customer.api.cart.add(book.id, quantity), 400, MESSAGES.quantityRange);
			});
		}

		test('the per-book limit of 10 counts copies already in the cart', async ({ customer, testBooks }) => {
			const book = await testBooks.create({ stock: 50 });
			await expectStatus(await customer.api.cart.add(book.id, 10), 201);

			await expectError(await customer.api.cart.add(book.id, 1), 400, MESSAGES.quantityRange);
		});
	});

	test('C5: each customer has an independent cart', async ({ newCustomer, testBooks }) => {
		const [anna, boris] = [await newCustomer(), await newCustomer()];
		const book = await testBooks.create({ price: 10 });

		await expectStatus(await anna.api.cart.add(book.id, 2), 201);

		expect((await expectStatus<Cart>(await boris.api.cart.get(), 200)).itemCount).toBe(0);
		expect((await expectStatus<Cart>(await anna.api.cart.get(), 200)).itemCount).toBe(2);
	});

	test('G2: the cart requires a login', async ({ guestApi }) => {
		await expectError(await guestApi.cart.get(), 401, MESSAGES.authRequired);
	});

	test('G4: changing a book that is not in the cart returns 404', async ({ customer, testBooks }) => {
		const book = await testBooks.create();

		await expectError(await customer.api.cart.update(book.id, 2), 404, `Book ${book.id} is not in the cart`);
	});
});
