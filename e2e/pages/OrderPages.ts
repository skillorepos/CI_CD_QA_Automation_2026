import { expect, type Locator, type Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class OrderPage extends BasePage {
	readonly heading: Locator;
	readonly status: Locator;
	readonly items: Locator;
	readonly subtotal: Locator;
	readonly discount: Locator;
	readonly shipping: Locator;
	readonly total: Locator;
	readonly shippingAddress: Locator;
	readonly cancelButton: Locator;

	constructor(page: Page) {
		super(page);
		this.heading = page.locator('#order h1');
		this.status = page.locator('#order [data-testid="order-status"]');
		this.items = page.locator('#order [data-testid="order-item"]');
		this.subtotal = page.locator('#order [data-testid="subtotal"]');
		this.discount = page.locator('#order [data-testid="discount"]');
		this.shipping = page.locator('#order [data-testid="shipping"]');
		this.total = page.locator('#order [data-testid="total"]');
		this.shippingAddress = page.locator('#order [data-testid="shipping-address"]');
		this.cancelButton = page.locator('#order #cancel');
	}

	async open(orderId: number): Promise<void> {
		await this.page.goto(`/orders/${orderId}`);
		await expect(this.heading).toBeVisible();
	}

	// Cells of one order line: Book | Price | Quantity | Line total.
	item(title: string): Locator {
		return this.page.locator(`xpath=//tr[@data-testid="order-item"][td[1][normalize-space()="${title}"]]`);
	}

	itemCell(title: string, column: 'price' | 'quantity' | 'lineTotal'): Locator {
		const index = { price: 2, quantity: 3, lineTotal: 4 }[column];
		return this.item(title).locator(`xpath=./td[${index}]`);
	}

	// "Cancel order" asks for confirmation with a native confirm() dialog.
	async cancelOrder(): Promise<void> {
		this.page.once('dialog', (dialog) => dialog.accept());
		await this.cancelButton.click();
	}
}

export class OrdersPage extends BasePage {
	readonly rows: Locator;
	readonly noOrders: Locator;

	constructor(page: Page) {
		super(page);
		this.rows = page.locator('#orders [data-testid="order-row"]');
		this.noOrders = page.locator('#orders [data-testid="no-orders"]');
	}

	async open(): Promise<void> {
		await this.page.goto('/orders');
		await expect(this.rows.first().or(this.noOrders)).toBeVisible();
	}

	row(orderId: number): Locator {
		return this.page.locator(`#orders [data-testid="order-row"][data-order-id="${orderId}"]`);
	}

	// Columns: Order | Date | Items | Total | Status.
	cell(orderId: number, column: 'items' | 'total' | 'status'): Locator {
		const index = { items: 3, total: 4, status: 5 }[column];
		return this.row(orderId).locator(`xpath=./td[${index}]`);
	}
}
