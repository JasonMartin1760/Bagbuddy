import type {Route} from './+types/sitemap.$type.$page[.xml]';
import {getSitemap} from '@shopify/hydrogen';
import {PRODUCT_PRICING} from '~/config/pricing';
import {SITE_URL, canonicalUrl, LANDING_PATH} from '~/lib/seo';
import {escapeXml, xmlResponse} from '~/lib/sitemap';

/**
 * Stable content dates for storefront pages. Update a date when the content of
 * that page changes; never use the time of the sitemap request.
 */
const HOME_UPDATED = '2026-12-29';
const LANDING_UPDATED = '2026-12-29';
const PRODUCTS_UPDATED = '2026-12-29';

const STATIC_PAGES = [
  {path: '/', lastmod: HOME_UPDATED},
  {path: LANDING_PATH, lastmod: LANDING_UPDATED},
  {path: '/book-pickup', lastmod: '2026-12-27'},
];

type ProductDate = {handle: string; updatedAt: string} | null;
type ProductsResult = {
  coloradoSprings: ProductDate;
  woodlandPark: ProductDate;
  bag: ProductDate;
};

// Shopify's sitemap endpoint reports the request time for these products.
// The product records themselves contain their actual modification dates.
const PRODUCTS_QUERY = `#graphql
  query SeoSitemapProducts {
    coloradoSprings: product(handle: "pickup-colorado-springs") {
      handle
      updatedAt
    }
    woodlandPark: product(handle: "pickup-woodland-park") {
      handle
      updatedAt
    }
    bag: product(handle: "dumpster-bag") {
      handle
      updatedAt
    }
  }
` as const;

const KEY_PRODUCTS = [
  PRODUCT_PRICING['pickup-colorado-springs'].handle,
  PRODUCT_PRICING['pickup-woodland-park'].handle,
  PRODUCT_PRICING['dumpster-bag'].handle,
];

const DYNAMIC_TYPES = new Set([
  'products',
  'pages',
  'articles',
  'blogs',
  'metaObjects',
]);

type Entry = {path: string; lastmod?: string};

function validDate(value?: string): string | undefined {
  if (!value) return undefined;
  const time = Date.parse(value);
  return Number.isNaN(time) ? undefined : value;
}

function latest(...values: Array<string | undefined>): string | undefined {
  const dates = values
    .map(validDate)
    .filter((value): value is string => Boolean(value));
  return dates.sort((a, b) => Date.parse(b) - Date.parse(a))[0];
}

function decodePath(path: string): string {
  return path.replace(/&amp;/g, '&');
}

export async function loader({
  params,
  context: {storefront},
}: Route.LoaderArgs) {
  const {type, page} = params;
  if (!/^[1-9]\d*$/.test(page)) {
    throw new Response('Not found', {status: 404});
  }

  let entries: Entry[] = [];
  if (type === 'static') {
    if (page !== '1') throw new Response('Not found', {status: 404});
    entries = STATIC_PAGES;
  } else if (type === 'products') {
    if (page === '1') {
      let data: ProductsResult | undefined;
      try {
        data = await storefront.query<ProductsResult, typeof PRODUCTS_QUERY>(
          PRODUCTS_QUERY,
          {
            cache: storefront.CacheCustom({
              mode: 'public',
              maxAge: 300,
              staleWhileRevalidate: 86400,
            }),
          },
        );
      } catch (error) {
        console.warn(
          'Sitemap: could not load product modification dates',
          error,
        );
      }
      const products = [data?.coloradoSprings, data?.woodlandPark, data?.bag];
      // Only the pickups and the dumpster bag are promoted to search engines.
      // Add-on fees are part of the pickup flow.
      entries = KEY_PRODUCTS.map((handle, index) => ({
        path: '/products/' + handle,
        lastmod: latest(PRODUCTS_UPDATED, products[index]?.updatedAt),
      }));
    }
  } else {
    if (!DYNAMIC_TYPES.has(type)) {
      throw new Response('Not found', {status: 404});
    }

    const response = await getSitemap({
      storefront,
      request: new Request(SITE_URL + '/sitemap/' + type + '/' + page + '.xml'),
      params,
      // The storefront serves one language only; there are no locale URLs.
      locales: [],
      getLink: ({type: resourceType, baseUrl, handle}) =>
        baseUrl + '/' + resourceType + '/' + (handle ?? ''),
    });
    const xml = await response.text();
    const resources = new Map<string, string | undefined>();
    for (const match of xml.matchAll(/<url>([\s\S]*?)<\/url>/g)) {
      const loc = match[1].match(/<loc>([\s\S]*?)<\/loc>/)?.[1];
      if (!loc) continue;
      const path = decodePath(new URL(loc).pathname);
      // Hydrogen emits the homepage when a resource sitemap is empty.
      if (path === '/') continue;
      const lastmod = match[1].match(/<lastmod>([\s\S]*?)<\/lastmod>/)?.[1];
      resources.set(path, validDate(lastmod));
    }

    entries = [...resources].map(([path, lastmod]) => ({
      path,
      lastmod:
        path === '/pages/contact' ? latest(lastmod, '2026-12-26') : lastmod,
    }));
  }

  const urls = entries
    .map((entry) => {
      const lastmod = validDate(entry.lastmod);
      return (
        '  <url>\n    <loc>' +
        escapeXml(canonicalUrl(entry.path)) +
        '</loc>' +
        (lastmod ? '\n    <lastmod>' + lastmod + '</lastmod>' : '') +
        '\n  </url>\n'
      );
    })
    .join('');

  return xmlResponse(
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls +
      '</urlset>',
  );
}
