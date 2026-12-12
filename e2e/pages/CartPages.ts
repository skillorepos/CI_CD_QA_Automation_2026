import { expect, type Locator, type Page } from '@playwright/test';
import type { ShippingAddress } from '../api/types';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
	readonly rows: Locator;
	readonly subtotal: Locator;
	readonly shipping: Locator;
	readonly total: Locator;
	readonly shippingHint: Locator;
	readonly emptyCart: Locator;
	readonly checkoutLink: Locator;

	constructor(page: Page) {
		super(page);
		this.rows = page.locator('#cart [data-testid="cart-row"]');
		this.subtotal = page.locator('#cart [data-testid="subtotal"]');
		this.shipping = page.locator('#cart [data-testid="shipping"]');
		this.total = page.locator('#cart [data-testid="total"]');
		this.shippingHint = page.locator('#cart [data-testid="shipping-hint"]');
		this.emptyCart = page.locator('#cart [data-testid="empty-cart"]');
		this.checkoutLink = page.locator('xpath=//div[@id="cart"]//a[normalize-space()="Proceed to checkout"]');
	}

	async open(): Promise<void> {
		await this.page.goto('/cart');
		await expect(this.rows.first().or(this.emptyCart)).toBeVisible();
	}

	row(bookId: number): Locator {
		return this.page.locator(`#cart [data-testid="cart-row"][data-book-id="${bookId}"]`);
	}

	quantity(bookId: number): Locator {
		return this.page.locator(`#cart input[data-qty="${bookId}"]`);
	}

	lineTotal(bookId: number): Locator {
		return this.row(bookId).locator('[data-testid="line-total"]');
	}

	// The cart saves a new quantity on "change", which fires when the field loses focus.
	async setQuantity(bookId: number, quantity: number): Promise<void> {
		await this.quantity(bookId).fill(String(quantity));
		await this.quantity(bookId).press('Tab');
	}

	async remove(bookId: number): Promise<void> {
		await this.page.locator(`#cart button[data-remove="${bookId}"]`).click();
	}
}

export class CheckoutPage extends BasePage {
	readonly fullName: Locator;
	readonly address: Locator;
	readonly city: Locator;
	readonly postcode: Locator;
	readonly placeOrderButton: Locator;
	readonly promoCode: Locator;
	readonly applyPromoButton: Locator;
	readonly itemCount: Locator;
	readonly subtotal: Locator;
	readonly discount: Locator;
	readonly shipping: Locator;
	readonly total: Locator;

	constructor(page: Page) {
		super(page);
		this.fullName = page.locator('#checkout-form input[name="fullName"]');
		this.address = page.locator('#checkout-form input[name="address"]');
		this.city = page.locator('#checkout-form input[name="city"]');
		this.postcode = page.locator('#checkout-form input[name="postcode"]');
		this.placeOrderButton = page.locator('#checkout-form button[type="submit"]');
		this.promoCode = page.locator('#promo-form input[name="promo"]');
		this.applyPromoButton = page.locator('#promo-form button[type="submit"]');
		this.itemCount = page.locator('#summary [data-testid="item-count"]');
		this.subtotal = page.locator('#summary [data-testid="subtotal"]');
		this.discount = page.locator('#summary [data-testid="discount"]');
		this.shipping = page.locator('#summary [data-testid="shipping"]');
		this.total = page.locator('#summary [data-testid="total"]');
	}

	async open(): Promise<void> {
		await this.page.goto('/checkout');
		await expect(this.total).toBeVisible();
	}

	async applyPromo(code: string): Promise<void> {
		await this.promoCode.fill(code);
		await this.applyPromoButton.click();
	}

	async fillShipping({ fullName, address, city, postcode }: ShippingAddress): Promise<void> {
		await this.fullName.fill(fullName);
		await this.address.fill(address);
		await this.city.fill(city);
		await this.postcode.fill(postcode);
	}

	async placeOrder(shipping: ShippingAddress): Promise<void> {
		await this.fillShipping(shipping);
		await this.placeOrderButton.click();
	}
}
