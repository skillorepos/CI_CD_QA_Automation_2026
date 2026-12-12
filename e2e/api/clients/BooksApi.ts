import type { BookInput, BookQuery } from '../types';
import { BaseApi } from './BaseApi';

export class BooksApi extends BaseApi {
	list(query: BookQuery = {}) {
		return this.request.get('/api/books', { params: { ...query } });
	}

	get(id: number | string) {
		return this.request.get(`/api/books/${id}`);
	}

	create(body: BookInput | Record<string, unknown>) {
		return this.request.post('/api/books', { data: body, headers: this.headers });
	}

	update(id: number, body: Partial<BookInput> | Record<string, unknown>) {
		return this.request.patch(`/api/books/${id}`, { data: body, headers: this.headers });
	}

	delete(id: number) {
		return this.request.delete(`/api/books/${id}`, { headers: this.headers });
	}

	genres() {
		return this.request.get('/api/genres');
	}
}
