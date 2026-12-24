import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { defineConfig } from 'astro/config';
import { pagePath, sonyShutterId, sonyShutterPreview } from './src/data/seo.mjs';

const site = 'https://xhs-minitool.wenyuanw.me';
const sonyShutterDemo = `/demos/${sonyShutterId}`;

export default defineConfig({
  output: 'static',
  site,
  trailingSlash: 'ignore',
  redirects: {
    [sonyShutterDemo]: { status: 301, destination: sonyShutterPreview },
  },
  integrations: [{
    name: 'website-sitemap',
    hooks: {
      'astro:build:done': async ({ dir, pages, logger }) => {
        const excludedPaths = new Set(['/404/', '/docs/', pagePath(sonyShutterDemo)]);
        const paths = new Set(
          pages.map(({ pathname }) => pagePath(new URL(pathname, site).pathname))
            .filter((pathname) => !excludedPaths.has(pathname)),
        );
        if (existsSync(new URL(`.${sonyShutterPreview}index.html`, dir))) {
          paths.add(sonyShutterPreview);
        }

        const entries = [...paths].sort().map((pathname) => {
          const url = new URL(pathname, site).href.replaceAll('&', '&amp;');
          return `  <url><loc>${url}</loc></url>`;
        });
        const sitemap = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...entries,
          '</urlset>',
          '',
        ].join('\n');
        await writeFile(new URL('sitemap.xml', dir), sitemap);
        logger.info(`Created sitemap.xml with ${entries.length} URLs`);
      },
    },
  }],
});
