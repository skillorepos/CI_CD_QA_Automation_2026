import { expect, test } from '../../fixtures/test';
import { BookPage, CatalogPage } from '../../pages/CatalogPage';
import { uniqueId } from '../../test-data/factories';
import { MESSAGES } from '../../test-data/messages';

// Every test creates its own books with a unique tag and searches for that tag,
// so books created or bought by parallel tests never change the expected results.
test.describe('Finding books', () => {
	test('B1: searching by part of a title or an author shows only matching books @smoke', async ({ page, testBooks }) => {
		const tag = uniqueId();
		const byTitle = await testBooks.create({ title: `Ocean ${tag} Tales` });
		const byAuthor = await testBooks.create({ author: `Writer ${tag}` });
		const other = await testBooks.create();
		const catalog = new CatalogPage(page);

		await catalog.open();
		await catalog.searchFor(tag.toUpperCase());

		await expect(catalog.titles).toHaveText([byTitle.title, byAuthor.title]);
		await expect(catalog.resultsCount).toHaveText('2 books found');
		await expect(catalog.card(other.title)).toBeHidden();
	});

	test('B2: filtering by genre shows only books of that genre', async ({ page, testBooks }) => {
		const history = await testBooks.create({ genre: 'History' });
		const kids = await testBooks.create({ genre: 'Kids' });
		const catalog = new CatalogPage(page);

		await catalog.open();
		await catalog.filterByGenre('History');

		await expect(page).toHaveURL(/[?&]genre=History(&|$)/);
		await expect(catalog.card(kids.title)).toBeHidden();
		await expect(catalog.card(history.title)).toBeVisible();
		await expect(catalog.cardsNotInGenre('History')).toHaveCount(0);
	});

	test('B3: sorting by price orders the results in both directions', async ({ page, testBooks }) => {
		const tag = uniqueId();
		for (const price of [30, 10.5, 20]) await testBooks.create({ title: `Sort ${tag} ${price}`, price });
		const catalog = new CatalogPage(page);

		await catalog.open();
		await catalog.searchFor(tag);
		await catalog.sortBy('price-asc');
		await expect(catalog.prices).toHaveText(['€10.50', '€20.00', '€30.00']);

		await catalog.sortBy('price-desc');
		await expect(catalog.prices).toHaveText(['€30.00', '€20.00', '€10.50']);
	});

	test('B4: a search with no matches tells the user nothing was found', async ({ page }) => {
		const catalog = new CatalogPage(page);

		await catalog.open();
		await catalog.searchFor(`no-such-book-${uniqueId()}`);

		await expect(catalog.noResults).toHaveText(MESSAGES.noResults);
		await expect(catalog.resultsCount).toHaveText('0 books found');
		await expect(catalog.cards).toHaveCount(0);
	});

	test('B5: a link with filters in the URL opens the catalog with those filters applied', async ({ page, testBooks }) => {
		const tag = uniqueId();
		const cheap = await testBooks.create({ title: `Link ${tag} A`, genre: 'Fantasy', price: 5 });
		const pricey = await testBooks.create({ title: `Link ${tag} B`, genre: 'Fantasy', price: 45 });
		await testBooks.create({ title: `Link ${tag} C`, genre: 'Science', price: 25 });
		const catalog = new CatalogPage(page);

		await catalog.open(`?search=${tag}&genre=Fantasy&sort=price-desc`);

		await expect(catalog.search).toHaveValue(tag);
		await expect(catalog.genre).toHaveValue('Fantasy');
		await expect(catalog.sort).toHaveValue('price-desc');
		await expect(catalog.titles).toHaveText([pricey.title, cheap.title]);
	});

	test('B6: an out-of-stock book is clearly marked and cannot be added to the cart', async ({ page, testBooks }) => {
		const book = await testBooks.create({ stock: 0 });
		const catalog = new CatalogPage(page);
		const bookPage = new BookPage(page);

		await catalog.open(`?search=${encodeURIComponent(book.title)}`);
		await expect(catalog.card(book.title).locator('.badge.out')).toHaveText('Out of stock');
		await expect(catalog.card(book.title).locator('button')).toBeDisabled();

		await bookPage.open(book.id);
		await expect(bookPage.outOfStockBadge).toHaveText('Out of stock');
		await expect(bookPage.addButton).toBeDisabled();
		await expect(bookPage.quantity).toBeDisabled();
	});
});
