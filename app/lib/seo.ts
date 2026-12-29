import {PRODUCT_PRICING, type ProductKind} from '~/config/pricing';
import {SITE} from '~/config/site';

export const SITE_URL = 'https://bagbuddydumpsters.com';
export const LANDING_PATH = '/dumpster-bag-pickup';

/** Absolute canonical URL on the public domain, without tracking parameters. */
export function canonicalUrl(pathname: string): string {
  const path = pathname.replace(/\/+$/, '') || '/';
  return SITE_URL + (path.startsWith('/') ? path : '/' + path);
}

const AREAS = {
  coloradoSprings: {
    '@type': 'City',
    name: 'Colorado Springs, CO',
    containedInPlace: {'@type': 'State', name: 'Colorado'},
  },
  woodlandPark: {
    '@type': 'City',
    name: 'Woodland Park, CO',
    containedInPlace: {'@type': 'State', name: 'Colorado'},
  },
};

const BUSINESS_ID = SITE_URL + '/#business';

function pickupService(
  kind: Extract<
    ProductKind,
    'pickup-colorado-springs' | 'pickup-woodland-park'
  >,
  city: (typeof AREAS)[keyof typeof AREAS],
) {
  const product = PRODUCT_PRICING[kind];
  const url = canonicalUrl('/products/' + product.handle);
  return {
    '@type': 'Service',
    '@id': url + '#service',
    name: 'Dumpster bag pickup in ' + city.name,
    serviceType: 'Dumpster bag pickup',
    description:
      'Crane-truck pickup of a filled dumpster bag in ' + city.name + '.',
    provider: {'@id': BUSINESS_ID},
    areaServed: city,
    url,
    offers: {
      '@type': 'Offer',
      name: 'Dumpster bag pickup in ' + city.name,
      price: String(product.price),
      priceCurrency: 'USD',
      url,
      seller: {'@id': BUSINESS_ID},
      areaServed: city,
    },
  };
}

const bag = PRODUCT_PRICING['dumpster-bag'];
const bagUrl = canonicalUrl('/products/' + bag.handle);

const services = [
  pickupService('pickup-colorado-springs', AREAS.coloradoSprings),
  pickupService('pickup-woodland-park', AREAS.woodlandPark),
];

const bagProduct = {
  '@type': 'Product',
  '@id': bagUrl + '#product',
  name: 'Dumpster Bag',
  description:
    'Empty 4×8 ft dumpster bag that holds 3 cubic yards. Pickup is booked separately.',
  image: SITE_URL + SITE.bagImage.fallbackSrc,
  url: bagUrl,
  brand: {'@type': 'Brand', name: SITE.name},
  offers: {
    '@type': 'Offer',
    name: 'Dumpster Bag',
    price: String(bag.price),
    priceCurrency: 'USD',
    url: bagUrl,
    seller: {'@id': BUSINESS_ID},
  },
};

/** Service-area business: intentionally no street address. */
export const BUSINESS_JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'LocalBusiness',
      '@id': BUSINESS_ID,
      name: SITE.name,
      description:
        'Dumpster bags and crane-truck pickup in Colorado Springs and Woodland Park, Colorado.',
      url: SITE_URL + '/',
      telephone: '+1-719-419-2257',
      email: SITE.email,
      logo: SITE_URL + '/images/bagbuddy-logo-color.png',
      image: SITE_URL + '/images/bag-buddy-crane-truck.jpg',
      priceRange: '$30–$150',
      areaServed: [AREAS.coloradoSprings, AREAS.woodlandPark],
      hasOfferCatalog: {
        '@type': 'OfferCatalog',
        name: 'Dumpster bags and pickup',
        itemListElement: [...services, bagProduct].map((item) => ({
          ...item.offers,
          itemOffered: {'@id': item['@id']},
        })),
      },
    },
    ...services,
    bagProduct,
  ],
}).replace(/</g, '\\u003c');

/** Public Shopify checkout host. No secret is required. */
export function getCheckoutDomain(env: {
  PUBLIC_CHECKOUT_DOMAIN?: string;
  PUBLIC_STORE_DOMAIN?: string;
}): string {
  return (
    env.PUBLIC_CHECKOUT_DOMAIN ||
    env.PUBLIC_STORE_DOMAIN ||
    'ubfvrt-e0.myshopify.com'
  );
}
