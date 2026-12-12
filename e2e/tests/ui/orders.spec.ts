import { expectStatus } from '../../api/expectStatus';
import { placeOrder } from '../../api/steps';
import type { Book, Order } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { OrderPage, OrdersPage } from '../../pages/OrderPages';

test.describe('Orders', () => {
	test('E1: a placed order appears in "My orders" with its items, total and status', async ({ customerPage, customer, testBooks }) => {
		const book = await testBooks.create({ price: 9.5 });
		const order = await placeOrder(customer.api, [{ book, quantity: 2 }]);
		const ordersPage = new OrdersPage(customerPage);

		await ordersPage.open();

		await expect(ordersPage.rows).toHaveCount(1);
		await expect(ordersPage.cell(order.id, 'items')).toHaveText('2');
		await expect(ordersPage.cell(order.id, 'total')).toHaveText('€23.99');
		await expect(ordersPage.cell(order.id, 'status')).toHaveText('placed');
	});

	test('E2 E3: a customer cancels a placed order, the books go back into stock and it cannot be cancelled again @smoke', async ({ customerPage, customer, guestApi, testBooks }) => {
		const book = await testBooks.create({ stock: 4 });
		const order = await placeOrder(customer.api, [{ book, quantity: 3 }]);
		const orderPage = new OrderPage(customerPage);

		await orderPage.open(order.id);
		await expect(orderPage.status).toHaveText('placed');
		await orderPage.cancelOrder();

		await expect(orderPage.message).toHaveText(`Order #${order.id} was cancelled`);
		await expect(orderPage.status).toHaveText('cancelled');
		await expect(orderPage.cancelButton).toBeHidden();
		expect((await expectStatus<Book>(await guestApi.books.get(book.id), 200)).stock).toBe(4);
		expect((await expectStatus<Order>(await customer.api.orders.get(order.id), 200)).status).toBe('cancelled');
	});

	test('E4: a customer cannot open another customer\'s order', async ({ customerPage, newCustomer, testBooks }) => {
		const book = await testBooks.create();
		const owner = await newCustomer();
		const order = await placeOrder(owner.api, [{ book, quantity: 1 }]);
		const orderPage = new OrderPage(customerPage);

		await orderPage.open(order.id);

		await expect(orderPage.heading).toHaveText('Order not found');
		await expect(orderPage.cancelButton).toBeHidden();
		await expect(orderPage.shippingAddress).toBeHidden();
	});
});
