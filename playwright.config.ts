import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env.CI;
const PORT = Number(process.env.PORT ?? 3003);
// BASE_URL points the suite at an already running BookNest (for example a staging server).
const BASE_URL = process.env.BASE_URL ?? `http://localhost:${PORT}`;

export default defineConfig({
	testDir: './e2e/tests',
	timeout: 30_000,
	expect: { timeout: 5_000 },

	// Every test owns its data (see fixtures/test.ts), so tests can run in any order and in parallel.
	fullyParallel: true,
	forbidOnly: isCI,
	retries: isCI ? 2 : 0,
	workers: isCI ? 2 : undefined,

	// "blob" lets CI merge the reports of several shards into one HTML report.
	reporter: isCI
		? [['list'], ['html', { open: 'never' }], ['blob'], ['github']]
		: [['list'], ['html', { open: 'never' }]],

	use: {
		baseURL: BASE_URL,
		trace: 'retain-on-failure',
		screenshot: 'only-on-failure',
		video: 'retain-on-failure',
	},

	webServer: process.env.BASE_URL
		? undefined
		: {
				command: 'node libs/booknest/server.mjs',
				url: `${BASE_URL}/api/health`,
				env: { PORT: String(PORT) },
				reuseExistingServer: !isCI,
				timeout: 30_000,
			},

	projects: [
		{ name: 'api', testDir: './e2e/tests/api' },
		{ name: 'chrome', testDir: './e2e/tests/ui', use: { ...devices['Desktop Chrome'] } },
		{ name: 'firefox', testDir: './e2e/tests/ui', use: { ...devices['Desktop Firefox'] } },
	],
});
