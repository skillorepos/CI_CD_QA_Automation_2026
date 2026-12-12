import { expectError, expectStatus } from '../../api/expectStatus';
import type { Cart, Order } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { pricingCases } from '../../test-data/cases';
import { buildShipping } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

test.describe('Pricing API', () => {
	for (const { id, scenario, price, quantity, promo, expected } of pricingCases) {
		test(`${id}: ${scenario}`, async ({ customer, testBooks }) => {
			const book = await testBooks.create({ price, stock: 10 });
			await expectStatus(await customer.api.cart.add(book.id, quantity), 201);

			const cart = await expectStatus<Cart>(await customer.api.cart.get(promo), 200);
			expect(cart).toMatchObject(expected);

			// The order must charge exactly what the cart showed.
			const order = await expectStatus<Order>(await customer.api.orders.place({ shipping: buildShipping(), promoCode: promo }), 201);
			expect(order).toMatchObject({ ...expected, promoCode: promo ? promo.toUpperCase() : null });
		});
	}

	test('D3 G3: an unknown promo code is rejected by the cart and at checkout', async ({ customer, testBooks }) => {
		const book = await testBooks.create();
		await expectStatus(await customer.api.cart.add(book.id, 1), 201);

		await expectError(await customer.api.cart.get('FREEBOOKS'), 400, MESSAGES.promoInvalid);
		await expectError(await customer.api.orders.place({ shipping: buildShipping(), promoCode: 'FREEBOOKS' }), 400, MESSAGES.promoInvalid);
	});

	test('D3 G4: the promo lookup returns the percent for known codes and 404 for unknown ones', async ({ customer }) => {
		expect(await expectStatus(await customer.api.cart.promo('welcome10'), 200)).toEqual({ code: 'WELCOME10', percent: 10 });
		await expectError(await customer.api.cart.promo('WELCOME99'), 404, MESSAGES.promoInvalid);
	});
});
