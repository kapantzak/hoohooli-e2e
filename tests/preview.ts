const shop = new URL(process.env.BASE_URL ?? 'https://none.invalid');

// The live shop also has addresses at vercel.app, among them the one of `main`.
const isBranchPreview = /-git-(?!main-)[^.]+\.vercel\.app$/.test(shop.hostname);

/** Whether tests may place orders and create customers: never on the live shop. */
export const allowsTestOrders =
  shop.hostname === 'localhost' || (isBranchPreview && process.env.TEST_ORDERS === '1');

/** Opens a preview that is behind Vercel's login. Only for requests to the shop itself. */
export const previewHeaders: Record<string, string> =
  isBranchPreview && process.env.VERCEL_OIDC_TOKEN
    ? { 'x-vercel-trusted-oidc-idp-token': process.env.VERCEL_OIDC_TOKEN }
    : {};

export const shopOrigin = shop.origin;
