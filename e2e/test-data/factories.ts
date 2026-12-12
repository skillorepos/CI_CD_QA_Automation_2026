import { randomUUID } from 'node:crypto';
import type { BookInput, RegisterInput, ShippingAddress } from '../api/types';

// Short, unique and safe to type into search boxes and XPath expressions (no quotes).
export const uniqueId = (): string => randomUUID().replaceAll('-', '').slice(0, 10);

export function buildCustomer(overrides: Partial<RegisterInput> = {}): RegisterInput {
	const id = uniqueId();
	return {
		name: `QA Customer ${id}`,
		email: `qa.${id}@booknest.test`,
		password: `Secret${id}1`,
		...overrides,
	};
}

// Every test book has a unique title, so a search for it returns exactly that book,
// no matter what other tests create or buy at the same time.
export function buildBook(overrides: Partial<BookInput> = {}): BookInput {
	const id = uniqueId();
	return {
		title: `QA Book ${id}`,
		author: `QA Author ${id}`,
		genre: 'Technology',
		price: 10,
		stock: 20,
		description: 'Created by an automated test',
		...overrides,
	};
}

export function buildShipping(overrides: Partial<ShippingAddress> = {}): ShippingAddress {
	return {
		fullName: 'Maria Ivanova',
		address: '1 Vitosha Blvd',
		city: 'Sofia',
		postcode: '1000',
		...overrides,
	};
}
