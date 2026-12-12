import { expectStatus } from '../../api/expectStatus';
import { fillCart } from '../../api/steps';
import type { Cart } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { CartPage } from '../../pages/CartPages';
import { BookPage, CatalogPage } from '../../pages/CatalogPage';
import { uniqueId } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

test.describe('Cart', () => {
	test('C1: books added from the catalog appear in the cart and the badge counts every copy @smoke', async ({ customerPage, customer, testBooks }) => {
		const tag = uniqueId();
		const first = await testBooks.create({ title: `Cart ${tag} One` });
		const second = await testBooks.create({ title: `Cart ${tag} Two` });
		const catalog = new CatalogPage(customerPage);
		const cartPage = new CartPage(customerPage);

		await catalog.open(`?search=${tag}`);
		await catalog.addToCart(first.title);
		await expect(catalog.message).toHaveText(`"${first.title}" was added to your cart`);
		await expect(catalog.cartCount).toHaveText('1');
		await catalog.addToCart(second.title);
		await expect(catalog.cartCount).toHaveText('2');
		await catalog.addToCart(first.title);
		await expect(catalog.cartCount).toHaveText('3');

		await cartPage.open();
		await expect(cartPage.rows).toHaveCount(2);
		await expect(cartPage.quantity(first.id)).toHaveValue('2');
		await expect(cartPage.quantity(second.id)).toHaveValue('1');
		expect((await expectStatus<Cart>(await customer.api.cart.get(), 200)).itemCount).toBe(3);
	});

	test('C2 D2: changing a quantity updates the totals and crosses the free-shipping boundary', async ({ customerPage, customer, testBooks }) => {
		const book = await testBooks.create({ price: 12.5, stock: 10 });
		await fillCart(customer.api, [{ book, quantity: 1 }]);
		const cartPage = new CartPage(customerPage);

		await cartPage.open();
		await cartPage.setQuantity(book.id, 3);

		await expect(cartPage.lineTotal(book.id)).toHaveText('€37.50');
		await expect(cartPage.subtotal).toHaveText('€37.50');
		await expect(cartPage.shipping).toHaveText('€4.99');
		await expect(cartPage.total).toHaveText('€42.49');
		await expect(cartPage.shippingHint).toHaveText('Add €12.50 more to get free shipping.');

		await cartPage.setQuantity(book.id, 4);

		await expect(cartPage.lineTotal(book.id)).toHaveText('€50.00');
		await expect(cartPage.shipping).toHaveText('FREE');
		await expect(cartPage.total).toHaveText('€50.00');
		await expect(cartPage.shippingHint).toHaveText('You get free shipping!');
		await expect(cartPage.cartCount).toHaveText('4');
	});

	test('C3: removing books updates the cart and an empty cart says so', async ({ customerPage, customer, testBooks }) => {
		const kept = await testBooks.create({ price: 8 });
		const removed = await testBooks.create({ price: 6 });
		await fillCart(customer.api, [{ book: kept, quantity: 1 }, { book: removed, quantity: 2 }]);
		const cartPage = new CartPage(customerPage);

		await cartPage.open();
		await cartPage.remove(removed.id);

		await expect(cartPage.message).toHaveText(`"${removed.title}" was removed from your cart`);
		await expect(cartPage.row(removed.id)).toBeHidden();
		await expect(cartPage.subtotal).toHaveText('€8.00');
		await expect(cartPage.cartCount).toHaveText('1');

		await cartPage.remove(kept.id);

		await expect(cartPage.emptyCart).toContainText('Your cart is empty.');
		await expect(cartPage.cartCount).toHaveText('0');
	});

	test('C4: a customer cannot add more copies than are in stock', async ({ customerPage, customer, testBooks }) => {
		const book = await testBooks.create({ stock: 3 });
		const bookPage = new BookPage(customerPage);

		await bookPage.open(book.id);
		await expect(bookPage.stock).toHaveText('3 in stock');
		await bookPage.addToCart(4);

		await expect(bookPage.message).toHaveText(MESSAGES.onlyLeft(3, book.title));
		await expect(bookPage.message).toHaveClass(/error/);
		await expect(bookPage.cartCount).toHaveText('0');
		expect((await expectStatus<Cart>(await customer.api.cart.get(), 200)).items).toEqual([]);
	});

	test('C5: one customer\'s cart does not change another customer\'s cart', async ({ customerPage, newCustomer, testBooks }) => {
		const book = await testBooks.create();
		const otherCustomer = await newCustomer();
		await fillCart(otherCustomer.api, [{ book, quantity: 5 }]);
		const cartPage = new CartPage(customerPage);

		await cartPage.open();

		await expect(cartPage.emptyCart).toBeVisible();
		await expect(cartPage.cartCount).toHaveText('0');
	});
});
