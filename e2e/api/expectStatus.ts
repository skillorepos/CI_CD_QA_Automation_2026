import { expect, type APIResponse } from '@playwright/test';

// Checks the status code and returns the parsed JSON body.
// On a wrong status, the failure message shows the method, URL and the server's answer,
// which is what you need when reading a CI log.
export async function expectStatus<T = unknown>(response: APIResponse, status: number): Promise<T> {
	const text = await response.text();
	expect(response.status(), `Unexpected status for ${response.url()}\nResponse body: ${text || '<empty>'}`).toBe(status);
	return (text ? JSON.parse(text) : undefined) as T;
}

// Checks a documented error: status code + { error: "<message>" }.
export async function expectError(response: APIResponse, status: number, message: string | RegExp): Promise<void> {
	const body = await expectStatus<{ error: string }>(response, status);
	expect(body).toEqual({ error: expect.any(String) });
	if (typeof message === 'string') expect(body.error).toBe(message);
	else expect(body.error).toMatch(message);
}
