import type { APIRequestContext } from '@playwright/test';
import { AuthApi } from './clients/AuthApi';
import { BooksApi } from './clients/BooksApi';
import { CartApi } from './clients/CartApi';
import { OrdersApi } from './clients/OrdersApi';

export interface ApiClients {
	auth: AuthApi;
	books: BooksApi;
	cart: CartApi;
	orders: OrdersApi;
}

// All clients for one actor. No token = guest.
export function createApi(request: APIRequestContext, token?: string): ApiClients {
	return {
		auth: new AuthApi(request, token),
		books: new BooksApi(request, token),
		cart: new CartApi(request, token),
		orders: new OrdersApi(request, token),
	};
}
