import { expectStatus } from '../../api/expectStatus';
import { placeOrder } from '../../api/steps';
import type { Book } from '../../api/types';
import { expect, test } from '../../fixtures/test';
import { AdminPage } from '../../pages/AdminPage';
import { CatalogPage } from '../../pages/CatalogPage';
import { buildBook } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

test.describe('Administration', () => {
	test('F1: an admin adds a book that customers can then find and buy @smoke', async ({ adminPage, customer, guestApi, testBooks }) => {
		const input = buildBook({ genre: 'Science', price: 14.2, stock: 4 });
		const admin = new AdminPage(adminPage);

		await admin.open();
		await admin.addBook(input);

		await expect(admin.message).toHaveText(`Book "${input.title}" was added`);
		await expect(admin.rowByTitle(input.title)).toBeVisible();

		const [created] = await expectStatus<Book[]>(await guestApi.books.list({ search: input.title }), 200);
		if (!created) throw new Error(`"${input.title}" was not found through the API after it was added in the UI`);
		testBooks.track(created.id);
		expect(created).toMatchObject({ ...input, inStock: true });

		const order = await placeOrder(customer.api, [{ book: created, quantity: 2 }]);
		expect(order.items).toEqual([expect.objectContaining({ bookId: created.id, quantity: 2, lineTotal: 28.4 })]);
	});

	test('F2: adding a book with invalid data shows every validation problem', async ({ adminPage }) => {
		const admin = new AdminPage(adminPage);

		await admin.open();
		await admin.addBook({});

		await expect(admin.message).toHaveText(
			'Title is required; Author is required; Genre must be one of: Fiction, Fantasy, Science, History, Technology, Kids; ' +
				'Price must be a positive number; Stock must be a whole number of 0 or more',
		);
		await expect(admin.message).toHaveClass(/error/);
	});

	test('F3: an admin sets the stock to 0 and the catalog shows the book as out of stock', async ({ adminPage, testBooks }) => {
		const book = await testBooks.create({ stock: 5 });
		const admin = new AdminPage(adminPage);
		const catalog = new CatalogPage(adminPage);

		await admin.open();
		await admin.setStock(book.id, 0);
		await expect(admin.message).toHaveText(`Stock for "${book.title}" is now 0`);

		await catalog.open(`?search=${encodeURIComponent(book.title)}`);
		await expect(catalog.card(book.title).locator('.badge.out')).toHaveText('Out of stock');
		await expect(catalog.addToCartButton(book.title)).toHaveCount(0);
	});

	test('F4: an admin deletes a book and it disappears from the catalog', async ({ adminPage, guestApi, testBooks }) => {
		const book = await testBooks.create();
		const admin = new AdminPage(adminPage);
		const catalog = new CatalogPage(adminPage);

		await admin.open();
		await admin.deleteBook(book.id);

		await expect(admin.message).toHaveText(`Book "${book.title}" was deleted`);
		await expect(admin.row(book.id)).toBeHidden();
		await expectStatus(await guestApi.books.get(book.id), 404);

		await catalog.open(`?search=${encodeURIComponent(book.title)}`);
		await expect(catalog.noResults).toHaveText(MESSAGES.noResults);
	});

	test.describe('F5: customers and guests cannot manage books', () => {
		test('a customer sees "Access denied" and no admin link', async ({ customerPage }) => {
			const admin = new AdminPage(customerPage);

			await admin.open();

			await expect(admin.accessDenied).toHaveText(MESSAGES.accessDenied);
			await expect(admin.addBookButton).toHaveCount(0);
			await expect(admin.adminLink).toHaveCount(0);
		});

		test('a guest is asked to log in first', async ({ page }) => {
			const admin = new AdminPage(page);

			await admin.open();

			await expect(page).toHaveURL(`/login?returnTo=${encodeURIComponent('/admin')}`);
		});
	});
});
