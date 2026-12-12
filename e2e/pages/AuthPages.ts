import type { Locator, Page } from '@playwright/test';
import type { Credentials, RegisterInput } from '../api/types';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
	readonly email: Locator;
	readonly password: Locator;
	readonly submit: Locator;

	constructor(page: Page) {
		super(page);
		this.email = page.locator('#login-form input[name="email"]');
		this.password = page.locator('#login-form input[name="password"]');
		this.submit = page.locator('#login-form button[type="submit"]');
	}

	async open(): Promise<void> {
		await this.page.goto('/login');
	}

	async logIn({ email, password }: Credentials): Promise<void> {
		await this.email.fill(email);
		await this.password.fill(password);
		await this.submit.click();
	}
}

export class RegisterPage extends BasePage {
	readonly name: Locator;
	readonly email: Locator;
	readonly password: Locator;
	readonly submit: Locator;

	constructor(page: Page) {
		super(page);
		this.name = page.locator('#register-form input[name="name"]');
		this.email = page.locator('#register-form input[name="email"]');
		this.password = page.locator('#register-form input[name="password"]');
		this.submit = page.locator('#register-form button[type="submit"]');
	}

	async open(): Promise<void> {
		await this.page.goto('/register');
	}

	async register({ name, email, password }: RegisterInput): Promise<void> {
		await this.name.fill(name);
		await this.email.fill(email);
		await this.password.fill(password);
		await this.submit.click();
	}
}
