import { expect } from '@playwright/test';

// Runtime contracts: asymmetric matchers that describe the documented response shapes.
// Use them with toEqual (exact keys, catches extra fields such as a leaked password)
// or toMatchObject (only the listed keys).

const money = () => expect.any(Number);

export const userContract = {
	id: expect.any(Number),
	name: expect.any(String),
	email: expect.any(String),
	role: expect.stringMatching(/^(admin|customer)$/),
};

export const bookContract = {
	id: expect.any(Number),
	title: expect.any(String),
	author: expect.any(String),
	genre: expect.any(String),
	price: money(),
	stock: expect.any(Number),
	inStock: expect.any(Boolean),
	rating: expect.any(Number),
	description: expect.any(String),
};

export const lineItemContract = {
	bookId: expect.any(Number),
	title: expect.any(String),
	price: money(),
	quantity: expect.any(Number),
	lineTotal: money(),
};

const priceSummaryContract = {
	subtotal: money(),
	discountPercent: expect.any(Number),
	discount: money(),
	shipping: money(),
	total: money(),
};

export const cartContract = {
	items: expect.any(Array),
	itemCount: expect.any(Number),
	...priceSummaryContract,
};

export const orderContract = {
	id: expect.any(Number),
	userId: expect.any(Number),
	status: expect.stringMatching(/^(placed|cancelled)$/),
	createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
	shippingAddress: {
		fullName: expect.any(String),
		address: expect.any(String),
		city: expect.any(String),
		postcode: expect.any(String),
	},
	// promoCode is string | null, and there is no asymmetric matcher for "one of" these types,
	// so tests that compare a whole order set it explicitly (null or the code they used).
	items: expect.any(Array),
	...priceSummaryContract,
};
