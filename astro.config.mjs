// @ts-check
import { defineConfig, passthroughImageService } from 'astro/config';
import { siteUrl } from './src/site.config.ts';
import tailwindcss from '@tailwindcss/vite';


export default defineConfig({
  site: siteUrl,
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
