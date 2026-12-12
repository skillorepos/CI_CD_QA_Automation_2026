import type { ShippingAddress } from '../api/types';
import { MESSAGES } from './messages';

// Data-driven cases. Each row becomes its own test with its own name in the report.

export const invalidRegistrations = [
	{ scenario: 'a one-letter name', input: { name: 'A' }, error: MESSAGES.nameTooShort },
	{ scenario: 'an email without a domain', input: { email: 'maria@' }, error: MESSAGES.emailInvalid },
	{ scenario: 'a password shorter than 8 characters', input: { password: 'abc123' }, error: MESSAGES.passwordWeak },
	{ scenario: 'a password without a number', input: { password: 'onlyletters' }, error: MESSAGES.passwordWeak },
];

export const invalidBooks = [
	{ scenario: 'an empty title', input: { title: '   ' }, error: 'Title is required' },
	{ scenario: 'a missing author', input: { author: undefined }, error: 'Author is required' },
	{ scenario: 'an unknown genre', input: { genre: 'Poetry' }, error: /^Genre must be one of: Fiction, Fantasy/ },
	{ scenario: 'a price of 0', input: { price: 0 }, error: 'Price must be a positive number' },
	{ scenario: 'a negative stock', input: { stock: -1 }, error: 'Stock must be a whole number of 0 or more' },
	{ scenario: 'a fractional stock', input: { stock: 1.5 }, error: 'Stock must be a whole number of 0 or more' },
];

// `ui: true` marks the cases that are also checked through the checkout form (the API spec runs all of them).
export const invalidShipping: { scenario: string; input: Partial<Record<keyof ShippingAddress, string>>; error: string; ui?: boolean }[] = [
	{ scenario: 'an empty full name', input: { fullName: '' }, error: 'Full name is required', ui: true },
	{ scenario: 'an empty address', input: { address: '  ' }, error: 'Address is required' },
	{ scenario: 'an empty city', input: { city: '' }, error: 'City is required' },
	{ scenario: 'a 3-digit postcode', input: { postcode: '100' }, error: 'Postcode must be exactly 4 digits', ui: true },
	{ scenario: 'a postcode with letters', input: { postcode: '10a0' }, error: 'Postcode must be exactly 4 digits' },
];

// Pricing rules (README "Business rules"): shipping €4.99, free when
// subtotal - discount >= €50.00, discount rounded to the cent.
// Expected values are written out by hand from the rules, NOT calculated with the app's formula.
export const pricingCases = [
	{
		id: 'D2',
		scenario: 'a subtotal 1 cent below the threshold pays shipping',
		price: 49.99, quantity: 1, promo: undefined,
		expected: { subtotal: 49.99, discountPercent: 0, discount: 0, shipping: 4.99, total: 54.98 },
	},
	{
		id: 'D2',
		scenario: 'a subtotal exactly at the threshold ships for free',
		price: 25, quantity: 2, promo: undefined,
		expected: { subtotal: 50, discountPercent: 0, discount: 0, shipping: 0, total: 50 },
	},
	{
		id: 'D4',
		scenario: 'WELCOME10 moves a €50.00 order back to paid shipping',
		price: 50, quantity: 1, promo: 'WELCOME10',
		expected: { subtotal: 50, discountPercent: 10, discount: 5, shipping: 4.99, total: 49.99 },
	},
	{
		id: 'D3',
		scenario: 'bookworm20 in lower case still gives 20% and keeps free shipping at exactly €50.00',
		price: 31.25, quantity: 2, promo: 'bookworm20',
		expected: { subtotal: 62.5, discountPercent: 20, discount: 12.5, shipping: 0, total: 50 },
	},
	{
		id: 'D3',
		scenario: 'a half-cent discount is rounded to the nearest cent',
		price: 12.35, quantity: 1, promo: 'WELCOME10',
		expected: { subtotal: 12.35, discountPercent: 10, discount: 1.24, shipping: 4.99, total: 16.1 },
	},
] as const;
