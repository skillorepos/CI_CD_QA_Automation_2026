import { expect, type Locator, type Page } from '@playwright/test';
import type { Genre, SortOption } from '../api/types';
import { BasePage } from './BasePage';

export class CatalogPage extends BasePage {
	readonly search: Locator;
	readonly genre: Locator;
	readonly sort: Locator;
	readonly searchButton: Locator;
	readonly resultsCount: Locator;
	readonly cards: Locator;
	readonly titles: Locator;
	readonly genreBadges: Locator;
	readonly prices: Locator;
	readonly noResults: Locator;

	constructor(page: Page) {
		super(page);
		this.search = page.locator('#filters input[name="search"]');
		this.genre = page.locator('#filters select[name="genre"]');
		this.sort = page.locator('#filters select[name="sort"]');
		this.searchButton = page.locator('#filters button[type="submit"]');
		this.resultsCount = page.locator('[data-testid="results-count"]');
		this.cards = page.locator('#books [data-testid="book-card"]');
		this.titles = this.cards.locator('h2 a');
		// The genre badge is the only badge without the "out" (out of stock) class.
		this.genreBadges = this.cards.locator('.badge:not(.out)');
		this.prices = this.cards.locator('[data-testid="book-price"]');
		this.noResults = page.locator('xpath=//ul[@id="books"]/li[contains(@class, "muted")]');
	}

	// The filters are disabled until the genres are loaded and the URL filters are restored.
	async open(query = ''): Promise<void> {
		await this.page.goto(`/${query}`);
		await expect(this.searchButton).toBeEnabled();
	}

	card(title: string): Locator {
		return this.page.locator(`xpath=//li[@data-testid="book-card"][.//h2/a[normalize-space()="${title}"]]`);
	}

	addToCartButton(title: string): Locator {
		return this.card(title).locator('button[data-add]');
	}

	// Cards whose genre badge is NOT the given genre. After filtering, there should be none.
	cardsNotInGenre(genre: string): Locator {
		return this.page.locator(
			`xpath=//li[@data-testid="book-card"][.//span[contains(@class, "badge") and not(contains(@class, "out")) and normalize-space() != "${genre}"]]`,
		);
	}

	async searchFor(text: string): Promise<void> {
		await this.search.fill(text);
		await this.searchButton.click();
	}

	async filterByGenre(genre: Genre): Promise<void> {
		await this.genre.selectOption(genre);
	}

	async sortBy(option: SortOption): Promise<void> {
		await this.sort.selectOption(option);
	}

	async addToCart(title: string): Promise<void> {
		await this.addToCartButton(title).click();
	}
}

export class BookPage extends BasePage {
	readonly title: Locator;
	readonly stock: Locator;
	readonly outOfStockBadge: Locator;
	readonly quantity: Locator;
	readonly addButton: Locator;

	constructor(page: Page) {
		super(page);
		this.title = page.locator('#book h1');
		this.stock = page.locator('#book [data-testid="stock"]');
		this.outOfStockBadge = this.stock.locator('.badge.out');
		this.quantity = page.locator('#add-form input[name="quantity"]');
		this.addButton = page.locator('#add-form button[type="submit"]');
	}

	async open(bookId: number): Promise<void> {
		await this.page.goto(`/books/${bookId}`);
		await expect(this.title).toBeVisible();
	}

	async addToCart(quantity: number): Promise<void> {
		await this.quantity.fill(String(quantity));
		await this.addButton.click();
	}
}
