import { defineConfig } from 'astro/config';
import { readFileSync } from 'node:fs';

const siteConfig = JSON.parse(
  readFileSync(new URL('./site.config.json', import.meta.url), 'utf8')
);

export default defineConfig({
  output: 'static',
  site: siteConfig.siteOrigin,
  base: siteConfig.basePath || '/',
  trailingSlash: 'ignore',
  build: {
    assets: '_astro',
  },
});
