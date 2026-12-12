import type { Locator, Page } from '@playwright/test';
import type { BookInput } from '../api/types';
import { BasePage } from './BasePage';

export class AdminPage extends BasePage {
	readonly title: Locator;
	readonly author: Locator;
	readonly genre: Locator;
	readonly price: Locator;
	readonly stock: Locator;
	readonly description: Locator;
	readonly addBookButton: Locator;
	readonly accessDenied: Locator;

	constructor(page: Page) {
		super(page);
		this.title = page.locator('#book-form input[name="title"]');
		this.author = page.locator('#book-form input[name="author"]');
		this.genre = page.locator('#book-form select[name="genre"]');
		this.price = page.locator('#book-form input[name="price"]');
		this.stock = page.locator('#book-form input[name="stock"]');
		this.description = page.locator('#book-form textarea[name="description"]');
		this.addBookButton = page.locator('#book-form button[type="submit"]');
		this.accessDenied = page.locator('#admin [data-testid="access-denied"]');
	}

	async open(): Promise<void> {
		await this.page.goto('/admin');
	}

	row(bookId: number): Locator {
		return this.page.locator(`#admin-books [data-testid="admin-book-row"][data-book-id="${bookId}"]`);
	}

	rowByTitle(title: string): Locator {
		return this.page.locator(`xpath=//tbody[@id="admin-books"]/tr[td[1][normalize-space()="${title}"]]`);
	}

	// Empty fields are left untouched, so tests can submit incomplete forms too.
	async addBook(book: Partial<BookInput>): Promise<void> {
		if (book.title !== undefined) await this.title.fill(book.title);
		if (book.author !== undefined) await this.author.fill(book.author);
		if (book.genre !== undefined) await this.genre.selectOption(book.genre);
		if (book.price !== undefined) await this.price.fill(String(book.price));
		if (book.stock !== undefined) await this.stock.fill(String(book.stock));
		if (book.description !== undefined) await this.description.fill(book.description);
		await this.addBookButton.click();
	}

	// The stock is saved on "change", which fires when the field loses focus.
	async setStock(bookId: number, stock: number): Promise<void> {
		const input = this.row(bookId).locator(`input[data-stock="${bookId}"]`);
		await input.fill(String(stock));
		await input.press('Tab');
	}

	// "Delete" asks for confirmation with a native confirm() dialog.
	async deleteBook(bookId: number): Promise<void> {
		this.page.once('dialog', (dialog) => dialog.accept());
		await this.row(bookId).locator(`button[data-delete="${bookId}"]`).click();
	}
}
