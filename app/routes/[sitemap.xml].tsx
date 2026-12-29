import type {Route} from './+types/[sitemap.xml]';
import {getSitemapIndex} from '@shopify/hydrogen';
import {SITE_URL, escapeXml, xmlResponse} from '~/lib/sitemap';

export async function loader({context: {storefront}}: Route.LoaderArgs) {
  const request = new Request(SITE_URL + '/sitemap.xml');
  const response = await getSitemapIndex({
    storefront,
    request,
    types: ['products', 'pages', 'articles', 'blogs'],
  });
  const xml = await response.text();
  const children = new Set<string>([
    SITE_URL + '/sitemap/static/1.xml',
    SITE_URL + '/sitemap/products/1.xml',
  ]);
  for (const match of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) {
    children.add(SITE_URL + new URL(match[1]).pathname);
  }

  return xmlResponse(
    '<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      [...children]
        .map(
          (url) => '  <sitemap><loc>' + escapeXml(url) + '</loc></sitemap>\n',
        )
        .join('') +
      '</sitemapindex>',
  );
}
