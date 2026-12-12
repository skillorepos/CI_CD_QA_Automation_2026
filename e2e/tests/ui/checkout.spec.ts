import { expectStatus } from '../../api/expectStatus';
import { fillCart } from '../../api/steps';
import type { Book, Cart, Order } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { CheckoutPage } from '../../pages/CartPages';
import { OrderPage } from '../../pages/OrderPages';
import { invalidShipping } from '../../test-data/cases';
import { buildShipping } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

test.describe('Checkout and pricing', () => {
	test('D1 D6: a customer buys books end to end and gets a correct confirmation @smoke', async ({ customerPage, customer, guestApi, testBooks }) => {
		const novel = await testBooks.create({ price: 20, stock: 5 });
		const guide = await testBooks.create({ price: 12.99, stock: 5 });
		await fillCart(customer.api, [{ book: novel, quantity: 2 }, { book: guide, quantity: 1 }]);
		const checkout = new CheckoutPage(customerPage);
		const orderPage = new OrderPage(customerPage);
		const shipping = buildShipping({ fullName: customer.user.name });

		await checkout.open();
		await expect(checkout.itemCount).toHaveText('3');
		await expect(checkout.total).toHaveText('€52.99');
		await checkout.placeOrder(shipping);

		await expect(customerPage).toHaveURL(/\/orders\/\d+\?placed=1$/);
		await expect(orderPage.message).toHaveText(MESSAGES.orderPlaced);
		await expect(orderPage.status).toHaveText('placed');
		await expect(orderPage.items).toHaveCount(2);
		await expect(orderPage.itemCell(novel.title, 'quantity')).toHaveText('2');
		await expect(orderPage.itemCell(novel.title, 'lineTotal')).toHaveText('€40.00');
		await expect(orderPage.itemCell(guide.title, 'quantity')).toHaveText('1');
		await expect(orderPage.subtotal).toHaveText('€52.99');
		await expect(orderPage.shipping).toHaveText('FREE');
		await expect(orderPage.total).toHaveText('€52.99');
		await expect(orderPage.shippingAddress).toContainText(`${shipping.postcode} ${shipping.city}`);
		await expect(orderPage.cartCount).toHaveText('0');

		expect((await expectStatus<Book>(await guestApi.books.get(novel.id), 200)).stock).toBe(3);
		expect((await expectStatus<Book>(await guestApi.books.get(guide.id), 200)).stock).toBe(4);
	});

	test('D3: a valid promo code reduces the total and an invalid one is rejected', async ({ customerPage, customer, testBooks }) => {
		const book = await testBooks.create({ price: 40 });
		await fillCart(customer.api, [{ book, quantity: 1 }]);
		const checkout = new CheckoutPage(customerPage);

		await checkout.open();
		await checkout.applyPromo('welcome10');

		await expect(checkout.message).toHaveText('Promo code WELCOME10 applied: 10% off');
		await expect(checkout.discount).toHaveText('-€4.00');
		await expect(checkout.total).toHaveText('€40.99');

		await checkout.applyPromo('FREEBOOKS');

		await expect(checkout.message).toHaveText(MESSAGES.promoInvalid);
		await expect(checkout.discount).toBeHidden();
		await expect(checkout.total).toHaveText('€44.99');
	});

	test('D4: a promo discount can move an order from free shipping back to paid shipping', async ({ customerPage, customer, testBooks }) => {
		const book = await testBooks.create({ price: 55 });
		await fillCart(customer.api, [{ book, quantity: 1 }]);
		const checkout = new CheckoutPage(customerPage);
		const orderPage = new OrderPage(customerPage);

		await checkout.open();
		await expect(checkout.shipping).toHaveText('FREE');
		await checkout.applyPromo('BOOKWORM20');

		await expect(checkout.discount).toHaveText('-€11.00');
		await expect(checkout.shipping).toHaveText('€4.99');
		await expect(checkout.total).toHaveText('€48.99');

		await checkout.placeOrder(buildShipping());

		await expect(orderPage.discount).toHaveText('-€11.00');
		await expect(orderPage.total).toHaveText('€48.99');
		const [order] = await expectStatus<Order[]>(await customer.api.orders.list(), 200);
		expect(order).toMatchObject({ promoCode: 'BOOKWORM20', discount: 11, shipping: 4.99, total: 48.99 });
	});

	test.describe('D5: checkout does not accept missing or invalid shipping details', () => {
		for (const { scenario, input, error } of invalidShipping.filter((c) => c.ui)) {
			test(`shows an error for ${scenario}`, async ({ customerPage, customer, testBooks }) => {
				const book = await testBooks.create();
				await fillCart(customer.api, [{ book, quantity: 1 }]);
				const checkout = new CheckoutPage(customerPage);

				await checkout.open();
				await checkout.placeOrder(buildShipping(input));

				await expect(checkout.message).toHaveText(error);
				await expect(customerPage).toHaveURL('/checkout');
				expect((await expectStatus<Cart>(await customer.api.cart.get(), 200)).itemCount).toBe(1);
			});
		}
	});
});
