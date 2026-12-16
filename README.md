[![Playwright CI](https://github.com/skillorepos/CI_CD_QA_Automation_2026/actions/workflows/playwright-ci.yml/badge.svg)](https://github.com/skillorepos/CI_CD_QA_Automation_2026/actions/workflows/playwright-ci.yml)

# BookNest: Playwright + TypeScript reference solution for CI/CD

This repository is the starting point for the **CI/CD for QA Automation** course.

It contains:

- [`libs/booknest/`](./libs/booknest): **BookNest**, a small online bookstore with a web UI and a REST API. It is the
  system under test, copied unchanged from the final project of the Playwright course. Pure Node.js:
  no database, no internet, no extra packages. All data lives in memory and resets on restart.
- A complete **Playwright + TypeScript** test framework for it: 56 API tests plus 34 UI tests that
  run in both Chrome and Firefox (**124 tests** in total). The suite is ready to run in parallel and in shards.

The test framework is one good solution to the
[final project task](https://github.com/skillorepos/TypeScript_Playwright_QA_Automation_2026/tree/main/lectures/07-final-project).
In this course we build GitHub Actions pipelines around it step by step. Start with the
[Lecture 1 demos](./demos/lecture-01/README.md), which include a workflow example to read.
The example stays outside `.github/workflows/` so it does not run until Lecture 2.

---

## Quick start

Requirements: **Node.js 22+** (see [`.nvmrc`](./.nvmrc)) and npm.

```bash
npm ci                       # install the exact versions from package-lock.json
npm run browsers:install     # download Chromium and Firefox (once per machine)
npm test                     # start BookNest automatically and run all 124 tests
npm run report               # open the HTML report of the last run
```

You never start the app by hand for the tests: Playwright's `webServer` runs `node libs/booknest/server.mjs`
and waits for `GET /api/health`. To explore the app yourself, run `npm start` and open
<http://localhost:3003>.

| Role     | Email                    | Password       |
| -------- | ------------------------ | -------------- |
| Admin    | `admin@booknest.test`    | `Admin123!`    |
| Customer | `customer@booknest.test` | `Customer123!` |

## Commands

| Command                  | What it runs                                              |
| ------------------------ | --------------------------------------------------------- |
| `npm test`               | everything: `api`, `chrome` and `firefox` projects        |
| `npm run test:api`       | API tests only (no browser needed, about 2 seconds)       |
| `npm run test:chrome`    | UI tests in Chrome                                        |
| `npm run test:firefox`   | UI tests in Firefox                                       |
| `npm run test:smoke`     | only tests tagged `@smoke` (16 critical-path tests)       |
| `npm run test:shard1`    | first half of the suite (`--shard=1/2`)                   |
| `npm run test:shard2`    | second half of the suite (`--shard=2/2`)                  |
| `npm run test:headed`    | Chrome UI tests in a visible browser                      |
| `npm run test:ui`        | Playwright UI mode (watch, time travel, pick tests)       |
| `npm run report`         | open the last HTML report                                 |
| `npm run typecheck`      | `tsc --noEmit`, the TypeScript check                      |
| `npm run browsers:install` | download Chromium and Firefox for Playwright            |
| `npm start`              | start BookNest on <http://localhost:3003>                 |

Any Playwright option can be added after `--`, for example
`npm test -- --project=chrome --grep "D1"` or `npm test -- --workers=4 --repeat-each=3`.

### Environment variables

| Variable   | Default                  | Effect                                                                                  |
| ---------- | ------------------------ | --------------------------------------------------------------------------------------- |
| `CI`       | not set                  | Set by GitHub Actions. Enables 2 retries, 2 workers, `forbidOnly`, and the `blob` and `github` reporters. |
| `PORT`     | `3003`                   | Port for the local BookNest server.                                                     |
| `BASE_URL` | `http://localhost:PORT`  | Test an already running BookNest instead. `webServer` is then skipped.                  |

No secrets are needed: the demo accounts are part of the app. When a pipeline lesson introduces
secrets, they will come from environment variables, never from the code.

---

## Project structure

```text
libs/                     applications the tests run against (the "dev servers")
  booknest/               BookNest, the system under test: server.mjs + public/ (do not change)
e2e/                      everything that belongs to the test framework
  api/
    clients/              one class per API area: AuthApi, BooksApi, CartApi, OrdersApi
    index.ts              createApi(request, token?) → all clients for one actor
    types.ts              TypeScript models of the API (compile-time)
    contracts.ts          runtime response contracts (asymmetric matchers)
    expectStatus.ts       status check that prints the response body on failure
    steps.ts              API setup steps: fillCart, placeOrder
  fixtures/test.ts        custom fixtures: sessions, unique customers, test books, logged-in pages
  pages/                  page objects with CSS and XPath locators
  test-data/              factories (unique data), data-driven cases, messages, demo accounts
  tests/
    api/                  *.api.spec.ts: project "api"
    ui/                   *.spec.ts: projects "chrome" and "firefox"
playwright.config.ts      projects, webServer, retries, reporters, artifacts
package.json              one install and all npm scripts for the whole repo
```

The app and the tests are separate: `libs/` knows nothing about the tests, and the tests reach the
app only over HTTP (`baseURL`). The same suite can therefore run against a local server, a Docker
container or a deployed environment (`BASE_URL`).

## How the tests are built

### Test isolation (the most important rule)

All tests share one in-memory server and run in parallel, so **no test depends on data that
another test can change**:

- **A new customer for every test.** The `customer` fixture registers a unique user through the API.
  Its cart and orders belong to that test only. `newCustomer()` creates more when a test needs
  two customers (cart isolation, someone else's order).
- **Every book a test touches is created by that test.** `testBooks.create()` adds a book with a
  unique title, a known price and a known stock through the admin API. After the test it is deleted.
  A cleanup failure fails the test, so it can't stay hidden.
- **Searches use the test's own unique tag**, so lists never include books from parallel tests.
  No test counts "all books" or buys seeded books.
- **Sessions are per test.** The admin and every customer get their own token, and each is
  logged out after the test.
- Accounts and orders cannot be deleted through the API. They stay until the server restarts,
  and the next CI run always starts with a fresh server.

Proof: `npm test -- --workers=4 --repeat-each=3` passes all 372 runs, and both shards pass on their own.

### Fast setup through the API

UI tests use the browser only for the behavior they check. Login, carts and orders are prepared
through the API. `customerPage` and `adminPage` write the session token into `localStorage`
exactly like the login page does, so no test clicks through the login form unless login is what
it tests.

### Locators: CSS and XPath in page objects

All locators live in [`e2e/pages/`](./e2e/pages), so a UI change means one edit:

- **CSS** for stable hooks: ids and `data-testid` attributes, plus form field names.
  Examples: `#checkout-form input[name="postcode"]` and `#cart [data-testid="total"]`.
- **XPath** when text or table structure is the anchor. For example, the line of a book in an order is
  `//tr[@data-testid="order-item"][td[1][normalize-space()="<title>"]]`, and a column is `./td[3]`.
- Tests contain **no selectors** and all **assertions**. Page objects contain no assertions,
  except waiting for a page to be ready in `open()`.

### Data-driven cases and exact money values

[`e2e/test-data/cases.ts`](./e2e/test-data/cases.ts) holds the invalid-input tables (registration, books,
shipping) and the pricing boundaries. Expected prices are written out by hand from the business
rules, for example €49.99 + €4.99 shipping = €54.98, and are never recalculated with the app's
formula. Every row is its own test with its own name in the report.

### API checks

- `expectStatus(response, 201)` fails with the URL and the response body, which is what you need
  when reading a CI log.
- `contracts.ts` checks the real response shape at runtime. `toEqual` with a contract also fails
  if an unexpected field appears, such as a leaked password.

### Test names and tags

Titles start with the business case ID from the task, for example
`D2: a subtotal exactly at the threshold ships for free`. A failed test in a CI log then points straight
to the broken business rule. `@smoke` marks the critical path for fast pipeline checks.

---

## Business cases covered

| Area | Cases | API spec | UI spec |
| --- | --- | --- | --- |
| A. Accounts | A1 register + log in, A2 invalid input, A3 duplicate email, A4 wrong password, A5 logout, A6 return after login | [auth.api](./e2e/tests/api/auth.api.spec.ts) | [auth](./e2e/tests/ui/auth.spec.ts) |
| B. Finding books | B1 search, B2 genre filter, B3 price sort, B4 no results, B5 filters from URL, B6 out of stock | (G3 bad sort) | [catalog](./e2e/tests/ui/catalog.spec.ts) |
| C. Cart | C1 add + badge, C2 quantity + totals, C3 remove + empty, C4 stock and 1–10 limits, C5 separate carts | [cart.api](./e2e/tests/api/cart.api.spec.ts) | [cart](./e2e/tests/ui/cart.spec.ts) |
| D. Checkout and pricing | D1 end to end, D2 free-shipping boundary, D3 promo codes and rounding, D4 promo removes free shipping, D5 invalid shipping, D6 stock reduced and re-checked | [pricing.api](./e2e/tests/api/pricing.api.spec.ts), [orders.api](./e2e/tests/api/orders.api.spec.ts) | [checkout](./e2e/tests/ui/checkout.spec.ts) |
| E. Orders | E1 order history, E2 cancel restores stock, E3 no second cancel, E4 others' orders hidden | [orders.api](./e2e/tests/api/orders.api.spec.ts) | [orders](./e2e/tests/ui/orders.spec.ts) |
| F. Administration | F1 add book then buy it, F2 validation, F3 stock 0, F4 delete, F5 no access for customers and guests | [books.api](./e2e/tests/api/books.api.spec.ts) | [admin](./e2e/tests/ui/admin.spec.ts) |
| G. API contract | G1 status + shape + fetch after create, G2 401/403, G3 400/409 messages, G4 404, G5 no password | all API specs | |

---

## Ready for CI

The config already does what pipelines need. The course lectures add the workflow files that use it:

| Lecture | What we add on top of this repo |
| --- | --- |
| 1. Version control and CI/CD fundamentals | [Local Playwright, Git, and workflow-reading demos](./demos/lecture-01/README.md) |
| 2. Your first pipeline | [Lecture 2 demos](./demos/lecture-02/lecture-2-gamma-first-successful-pipeline.md#workflow-examples-for-the-live-demo): run Playwright, upload reports, and use a variable and a dummy secret |
| 3. Parallel execution and sharding | a `matrix` for `--project=chrome/firefox` and `--shard=1/2, 2/2`; `npx playwright merge-reports` from `blob-report/` |
| 4. Flaky tests and log triage | retries, `--repeat-each`, traces (`retain-on-failure`) and the Trace Viewer, a quarantine tag |
| 5. Test execution reports | job summaries, Slack/email notifications, historical trends |
| 6. Capstone | a production-grade pipeline: smoke on every push, full suite on PRs, nightly cross-browser runs |

Generated folders (`test-results/`, `playwright-report/`, `blob-report/`) are ignored by git.
