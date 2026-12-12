import { orderContract } from '../../api/contracts';
import { expectError, expectStatus } from '../../api/expectStatus';
import type { Book, Cart, Order } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { invalidShipping } from '../../test-data/cases';
import { buildShipping } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

test.describe('Orders API', () => {
	test('D1 D6 G1: placing an order returns it, empties the cart and reduces the stock @smoke', async ({ customer, guestApi, testBooks }) => {
		const book = await testBooks.create({ price: 15, stock: 8 });
		await expectStatus(await customer.api.cart.add(book.id, 3), 201);
		const shipping = buildShipping();

		const response = await customer.api.orders.place({ shipping });
		const order = await expectStatus<Order>(response, 201);

		expect(order).toEqual({
			...orderContract,
			userId: customer.user.id,
			status: 'placed',
			shippingAddress: shipping,
			promoCode: null,
			items: [{ bookId: book.id, title: book.title, price: 15, quantity: 3, lineTotal: 45 }],
			subtotal: 45, discountPercent: 0, discount: 0, shipping: 4.99, total: 49.99,
		});
		expect(response.headers().location).toBe(`/api/orders/${order.id}`);
		expect(await expectStatus(await customer.api.orders.get(order.id), 200)).toEqual(order);
		expect((await expectStatus<Cart>(await customer.api.cart.get(), 200)).items).toEqual([]);
		expect((await expectStatus<Book>(await guestApi.books.get(book.id), 200)).stock).toBe(5);
	});

	test('E1: the order history shows only the customer\'s own orders, newest first', async ({ customer, testBooks }) => {
		const book = await testBooks.create();
		const placed: number[] = [];
		for (const quantity of [1, 2]) {
			await expectStatus(await customer.api.cart.add(book.id, quantity), 201);
			placed.push((await expectStatus<Order>(await customer.api.orders.place({ shipping: buildShipping() }), 201)).id);
		}

		const orders = await expectStatus<Order[]>(await customer.api.orders.list(), 200);

		expect(orders.map((order) => order.id)).toEqual(placed.toReversed());
		expect(orders.every((order) => order.userId === customer.user.id)).toBe(true);
	});

	test('E2 E3: a placed order can be cancelled once and its books go back into stock', async ({ customer, guestApi, testBooks }) => {
		const book = await testBooks.create({ stock: 6 });
		await expectStatus(await customer.api.cart.add(book.id, 4), 201);
		const order = await expectStatus<Order>(await customer.api.orders.place({ shipping: buildShipping() }), 201);
		expect((await expectStatus<Book>(await guestApi.books.get(book.id), 200)).stock).toBe(2);

		const cancelled = await expectStatus<Order>(await customer.api.orders.cancel(order.id), 200);

		expect(cancelled).toEqual({ ...order, status: 'cancelled' });
		expect((await expectStatus<Book>(await guestApi.books.get(book.id), 200)).stock).toBe(6);
		await expectError(await customer.api.orders.cancel(order.id), 409, MESSAGES.alreadyCancelled(order.id));
		expect((await expectStatus<Book>(await guestApi.books.get(book.id), 200)).stock).toBe(6);
	});

	test('E4 G4: another customer\'s order is reported as not found', async ({ customer, newCustomer, testBooks }) => {
		const book = await testBooks.create();
		await expectStatus(await customer.api.cart.add(book.id, 1), 201);
		const order = await expectStatus<Order>(await customer.api.orders.place({ shipping: buildShipping() }), 201);
		const stranger = await newCustomer();

		await expectError(await stranger.api.orders.get(order.id), 404, MESSAGES.orderNotFound(order.id));
		await expectError(await stranger.api.orders.cancel(order.id), 404, MESSAGES.orderNotFound(order.id));
		expect((await expectStatus<Order>(await customer.api.orders.get(order.id), 200)).status).toBe('placed');
	});

	test('D5 G3: an empty cart cannot be ordered', async ({ customer }) => {
		await expectError(await customer.api.orders.place({ shipping: buildShipping() }), 400, MESSAGES.cartEmpty);
	});

	test.describe('D5 G3: checkout rejects invalid shipping details', () => {
		for (const { scenario, input, error } of invalidShipping) {
			test(`rejects ${scenario} and keeps the cart`, async ({ customer, testBooks }) => {
				const book = await testBooks.create({ stock: 5 });
				await expectStatus(await customer.api.cart.add(book.id, 1), 201);

				await expectError(await customer.api.orders.place({ shipping: buildShipping(input) }), 400, error);

				expect((await expectStatus<Cart>(await customer.api.cart.get(), 200)).itemCount).toBe(1);
				expect(await expectStatus(await customer.api.orders.list(), 200)).toEqual([]);
			});
		}
	});

	test('D6: stock is checked again at checkout', async ({ customer, newCustomer, testBooks }) => {
		const book = await testBooks.create({ stock: 2 });
		const rival = await newCustomer();
		await expectStatus(await customer.api.cart.add(book.id, 2), 201);
		await expectStatus(await rival.api.cart.add(book.id, 2), 201);
		await expectStatus(await rival.api.orders.place({ shipping: buildShipping() }), 201);

		await expectError(await customer.api.orders.place({ shipping: buildShipping() }), 409, MESSAGES.outOfStock(book.title));
	});

	test('G2: orders require a login', async ({ guestApi }) => {
		await expectError(await guestApi.orders.list(), 401, MESSAGES.authRequired);
	});
});
