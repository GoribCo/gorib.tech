// Developer configuration only. Everything editors may change (site name, description,
// email, social links) lives in contents/site.md → getSite() in lib/content.ts.

const config = {
  // ── Site identity ──────────────────────────────────────────────────────────
  app: {
    version: '0.2.0',
  },

  // ── URLs ──────────────────────────────────────────────────────────────────
  // Override with NEXT_PUBLIC_SITE_URL env var in production.
  // Override with NEXT_PUBLIC_BASE_PATH for GitHub Pages sub-directory deploys.
  url: {
    site: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3010',
    basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? '',
  },

  // ── Dev server ─────────────────────────────────────────────────────────────
  dev: {
    port: 3010,
  },

  // ── Analytics ─────────────────────────────────────────────────────────────
  // Set NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX in your environment or GitHub Actions secret.
  analytics: {
    gaId: process.env.NEXT_PUBLIC_GA_ID ?? '',
  },

  // ── Ads (Google AdSense) ───────────────────────────────────────────────────
  // Off while empty: no Google code loads. Set NEXT_PUBLIC_ADSENSE_CLIENT=ca-pub-… (and NEXT_PUBLIC_ADSENSE_SLOT
  // for the site's own ad spaces) only after the steps in README → Advertising.
  ads: {
    client: process.env.NEXT_PUBLIC_ADSENSE_CLIENT ?? '',
    slot: process.env.NEXT_PUBLIC_ADSENSE_SLOT ?? '',
  },

  // ── Theme ──────────────────────────────────────────────────────────────────
  theme: {
    colorLight: '#ffffff',
    colorDark: '#10182b',
    primary: '#b3203a',
  },
} as const

export default config
