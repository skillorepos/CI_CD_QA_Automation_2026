import { BaseApi } from './BaseApi';

export class CartApi extends BaseApi {
	get(promo?: string) {
		return this.request.get('/api/cart', { headers: this.headers, params: promo === undefined ? undefined : { promo } });
	}

	add(bookId: number, quantity?: unknown) {
		return this.request.post('/api/cart/items', { data: { bookId, quantity }, headers: this.headers });
	}

	update(bookId: number, quantity: unknown) {
		return this.request.patch(`/api/cart/items/${bookId}`, { data: { quantity }, headers: this.headers });
	}

	remove(bookId: number) {
		return this.request.delete(`/api/cart/items/${bookId}`, { headers: this.headers });
	}

	promo(code: string) {
		return this.request.get(`/api/promo/${encodeURIComponent(code)}`);
	}
}
