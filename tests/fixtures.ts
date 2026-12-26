import { test as base, expect } from '@playwright/test';
import { previewHeaders, shopOrigin } from './preview';

// Every test in this suite runs against production. Block only the GA
// collection endpoint by default so an unexpected future change in
// hoohooli.gr's analytics implementation can never inject synthetic
// sessions into real production data, even in tests that don't expect
// analytics consent to be granted.
export const test = base.extend({
  context: async ({ context }, use) => {
    if (Object.keys(previewHeaders).length > 0) {
      // Not `extraHTTPHeaders`, which would send the token to Stripe and Google too.
      await context.route((url) => url.origin === shopOrigin, (route) =>
        route.continue({ headers: { ...route.request().headers(), ...previewHeaders } }));
    }
    await use(context);
  },
  page: async ({ page }, use) => {
    await page.route((url) => {
      return (url.hostname.includes('google-analytics.com') || url.hostname.includes('analytics.google.com'))
        && url.pathname.includes('collect');
    }, (route) => route.abort());
    // The same for Sentry, which this address of the site forwards to.
    await page.route('**/monitoring?*', (route) => route.fulfill({ json: {} }));
    await use(page);
  },
});

export { expect };
