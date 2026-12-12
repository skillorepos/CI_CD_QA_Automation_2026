import type { ApiClients } from './index';
import { expectStatus } from './expectStatus';
import type { Book, Cart, Order, OrderInput } from './types';
import { buildShipping } from '../test-data/factories';

// Setup steps through the API: fast, and they fail loudly if the setup itself is broken.

export async function fillCart(api: ApiClients, items: { book: Book; quantity: number }[]): Promise<Cart> {
	let cart: Cart | undefined;
	for (const { book, quantity } of items) cart = await expectStatus<Cart>(await api.cart.add(book.id, quantity), 201);
	if (!cart) throw new Error('fillCart needs at least one item');
	return cart;
}

export async function placeOrder(api: ApiClients, items: { book: Book; quantity: number }[], input: Partial<OrderInput> = {}): Promise<Order> {
	await fillCart(api, items);
	return expectStatus<Order>(await api.orders.place({ shipping: buildShipping(), ...input }), 201);
}
