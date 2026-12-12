import type { Locator, Page } from '@playwright/test';

// Parts every BookNest page shares: the header (rendered by libs/booknest/public/app.js) and the
// <p id="message"> status line used for success and error messages.
export abstract class BasePage {
	readonly cartCount: Locator;
	readonly currentUser: Locator;
	readonly logoutButton: Locator;
	readonly loginLink: Locator;
	readonly adminLink: Locator;
	readonly message: Locator;

	constructor(readonly page: Page) {
		this.cartCount = page.locator('header [data-testid="cart-count"]');
		this.currentUser = page.locator('header [data-testid="current-user"]');
		this.logoutButton = page.locator('header #logout');
		this.loginLink = page.locator('xpath=//header//a[normalize-space()="Log in"]');
		this.adminLink = page.locator('xpath=//header//nav/a[normalize-space()="Admin"]');
		this.message = page.locator('#message');
	}

	async logOut(): Promise<void> {
		await this.logoutButton.click();
	}
}
