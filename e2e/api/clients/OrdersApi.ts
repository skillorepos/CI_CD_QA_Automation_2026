import type { OrderInput } from '../types';
import { BaseApi } from './BaseApi';

export class OrdersApi extends BaseApi {
	place(body: OrderInput | Record<string, unknown>) {
		return this.request.post('/api/orders', { data: body, headers: this.headers });
	}

	list() {
		return this.request.get('/api/orders', { headers: this.headers });
	}

	get(id: number | string) {
		return this.request.get(`/api/orders/${id}`, { headers: this.headers });
	}

	cancel(id: number) {
		return this.request.post(`/api/orders/${id}/cancel`, { headers: this.headers });
	}
}
