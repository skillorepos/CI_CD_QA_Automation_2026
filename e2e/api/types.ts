// Shapes of the BookNest API (see libs/booknest/server.mjs). TypeScript checks them at compile time only;
// api/contracts.ts checks the real responses at runtime.

export const GENRES = ['Fiction', 'Fantasy', 'Science', 'History', 'Technology', 'Kids'] as const;
export type Genre = (typeof GENRES)[number];

export type SortOption = 'title' | 'price-asc' | 'price-desc' | 'rating';

export interface Credentials {
	email: string;
	password: string;
}

export interface RegisterInput extends Credentials {
	name: string;
}

export interface User {
	id: number;
	name: string;
	email: string;
	role: 'admin' | 'customer';
}

export interface LoginResponse {
	token: string;
	user: User;
}

export interface BookInput {
	title: string;
	author: string;
	genre: Genre;
	price: number;
	stock: number;
	description?: string;
}

export interface Book extends Required<BookInput> {
	id: number;
	rating: number;
	inStock: boolean;
}

export interface BookQuery {
	search?: string;
	genre?: Genre | '';
	sort?: SortOption | string;
}

export interface PriceSummary {
	subtotal: number;
	discountPercent: number;
	discount: number;
	shipping: number;
	total: number;
}

export interface LineItem {
	bookId: number;
	title: string;
	price: number;
	quantity: number;
	lineTotal: number;
}

export interface Cart extends PriceSummary {
	items: LineItem[];
	itemCount: number;
}

export interface ShippingAddress {
	fullName: string;
	address: string;
	city: string;
	postcode: string;
}

export interface OrderInput {
	shipping: ShippingAddress;
	promoCode?: string;
}

export type OrderStatus = 'placed' | 'cancelled';

export interface Order extends PriceSummary {
	id: number;
	userId: number;
	status: OrderStatus;
	createdAt: string;
	shippingAddress: ShippingAddress;
	promoCode: string | null;
	items: LineItem[];
}

export interface Promo {
	code: string;
	percent: number;
}

export interface ApiError {
	error: string;
}
