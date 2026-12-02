// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import { siteUrl } from './src/site.config.ts';
import tailwindcss from '@tailwindcss/vite';


// Deployment target. Defaults to the production domain at the root; the GitHub Pages workflow sets
// SITE_URL=https://joeypbrrr.github.io and BASE_PATH=/hushkit so every route, asset and worker URL
// is emitted under /hushkit/.
const site = process.env.SITE_URL || siteUrl;
const base = process.env.BASE_PATH || '/';

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'never',
  build: {
    // /about -> about.html (matches Cloudflare Pages' clean-URL behaviour, no redirects needed).
    format: 'file',
    inlineStylesheets: 'auto',
  },
  // No build-time image processing (sharp is deliberately not installed; see pnpm-workspace.yaml).
  image: { service: passthroughImageService() },
  devToolbar: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
    build: { assetsInlineLimit: 0, cssCodeSplit: true },
  },
});
