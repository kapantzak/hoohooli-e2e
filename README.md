# Hoohooli.gr - E2E

This project runs end-to-end tests against [https://hoohooli.gr](https://hoohooli.gr) using [Playwright](https://playwright.dev/).

## Setup

```bash
npm install
npx playwright install --with-deps chromium firefox webkit
cp .env.example .env
```

## Environment variables

- `BASE_URL`: the base URL of the site under test (default in `.env.example`: `https://hoohooli.gr`)

## Running tests

```bash
npm test          # run the full suite headless, all browsers
npm run test:ui   # run in Playwright's interactive UI mode
npm run report    # open the last HTML report
```

## New shop

`tests/purchase.spec.ts`, `tests/payment.spec.ts`, `tests/account.spec.ts` and `tests/reset-link.spec.ts` are for the new shop and fail on the current one. Merge them when the new shop goes live. Until then, run them against a local production build of the storefront:

```bash
BASE_URL=http://localhost:3100 npx playwright test --project=chromium
```

- They need the imported catalog and the courier prices of the backend's `npm run setup:shipping`.
- WebKit refuses the shop's secure cookies without HTTPS, so carts and logins fail there on `localhost`.
- The account test creates a customer, and the payment tests place orders with Stripe's test cards. They are skipped unless the shop is on `localhost` or a preview with `TEST_ORDERS=1`. The shop needs Stripe test keys.

Against a protected Vercel preview of a branch. In the storefront's folder, get a token for Vercel's login page, which works for 12 hours. Keep it in a file outside the projects:

```bash
vercel env pull <file> --environment development
```

Then here:

```bash
BASE_URL=https://<project>-git-<branch>-<team>.vercel.app TEST_ORDERS=1 node --env-file=<file> node_modules/.bin/playwright test --project=chromium
```

- Run one browser at a time. Together they compete for the last piece of a product, and the shop rightly refuses one of them.
- On macOS 27, this version of Playwright's Firefox hangs at the start ([report](https://github.com/microsoft/playwright/issues/42768)). Set `CFFIXED_USER_HOME` to an empty folder.

The preview of `main` is the live shop, so orders are never placed there.

## Project structure

- `pages/` — Page Object Model classes (one per page/component)
- `tests/` — Playwright spec files
- `playwright.config.ts` — browser projects, retries, trace/video/screenshot settings

## CI

`.github/workflows/e2e.yml` runs the suite daily at 01:00 UTC and on manual dispatch, against the `Production` GitHub Actions environment. On failure, it emails a notification and uploads the Playwright HTML report as a build artifact.
