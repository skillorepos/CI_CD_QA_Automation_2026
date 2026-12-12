import type { APIRequestContext } from '@playwright/test';

// Every client calls the API as one actor: a guest (no token), a customer or the admin.
// Methods return the raw APIResponse, so tests can check both success and error answers.
export abstract class BaseApi {
	constructor(
		protected readonly request: APIRequestContext,
		protected readonly token?: string,
	) {}

	protected get headers(): Record<string, string> {
		return this.token ? { Authorization: `Bearer ${this.token}` } : {};
	}
}
