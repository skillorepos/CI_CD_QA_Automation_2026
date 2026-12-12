import type { Credentials } from '../api/types';

// Seeded demo accounts (libs/booknest/server.mjs). Tests only log in as the admin; customers are always
// created per test, so no test can change another test's cart or orders.
export const ADMIN: Credentials = { email: 'admin@booknest.test', password: 'Admin123!' };

// The browser keeps the session in localStorage under these keys (libs/booknest/public/app.js).
export const SESSION_STORAGE_KEYS = { token: 'booknest.token', user: 'booknest.user' } as const;
