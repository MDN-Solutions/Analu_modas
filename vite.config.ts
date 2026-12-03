import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { store } from './src/config';

const logoPath = readFileSync(new URL('./src/logo-path.txt', import.meta.url), 'utf8').trim();

/** Injeta no HTML: símbolo do logo, tags de SEO dependentes de dados confirmados e JSON-LD. */
function storeHtml(): Plugin {
  return {
    name: 'analu-store-html',
    transformIndexHtml(html) {
      const site = store.siteUrl?.replace(/\/$/, '') ?? null;
      const head: string[] = [];
      if (site) {
        head.push(`<link rel="canonical" href="${site}/">`);
        head.push(`<meta property="og:url" content="${site}/">`);
      }
      head.push(`<meta property="og:image" content="${site ?? ''}/og.jpg">`);

      const ld: Record<string, unknown> = {
        '@context': 'https://schema.org',
        '@type': 'ClothingStore',
        name: store.name,
        sameAs: [`https://www.instagram.com/${store.instagram}/`],
      };
      if (site) ld.url = `${site}/`;
      if (store.address) {
        ld.address = {
          '@type': 'PostalAddress',
          streetAddress: `${store.address.street}, ${store.address.district}`,
          addressLocality: store.address.city,
          addressRegion: store.address.state,
          postalCode: store.address.postalCode,
          addressCountry: 'BR',
        };
      }
      if (store.whatsapp) ld.telephone = `+${store.whatsapp.replace(/\D/g, '')}`;
      head.push(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`);

      const symbol = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="logo" viewBox="0 0 2800 1064"><path fill="currentColor" fill-rule="evenodd" d="${logoPath}"/></symbol></svg>`;
      return html.replace('<!--SEO-->', head.join('\n    ')).replace('<!--LOGO_SYMBOL-->', symbol);
    },
  };
}

export default defineConfig({
  plugins: [storeHtml()],
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 700,
  },
  test: {
    environment: 'node',
  },
});
