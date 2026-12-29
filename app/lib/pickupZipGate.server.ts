import type {Storefront} from '@shopify/hydrogen';
import {findServiceZip, getServiceArea} from '~/data/serviceAreas';
import {
  findProductPricing,
  getPickupPricing,
  isPickupKind,
} from '~/config/pricing';
import {productDataCache} from '~/lib/cache';

export const PICKUP_ZIP_ATTRIBUTE = '_Pickup zip code';
export const AD_LANDING_ATTRIBUTE = '_Ad landing page';
export const BAG_VARIANT_ID = '51745050984551';

/** Known pickup variants. Shopify product data also identifies pickups. */
export const PICKUP_VARIANTS: Readonly<Record<string, string>> = {
  '51745051017319': 'colorado-springs',
  '51745051115623': 'woodland-park',
};

export const PICKUP_ZIP_ERROR =
  'Please confirm we serve your area before booking a pickup.';

type Attributes =
  | ReadonlyArray<{key: string; value?: string | null}>
  | null
  | undefined;

type PickupArea = string | null;

function variantNumber(id: unknown): string {
  return typeof id === 'string' ? (id.split('/').pop() ?? '') : '';
}

export function knownPickupArea(id: unknown): PickupArea {
  const number = variantNumber(id);
  return Object.prototype.hasOwnProperty.call(PICKUP_VARIANTS, number)
    ? PICKUP_VARIANTS[number]
    : null;
}

export function productPickupArea(product: {
  handle: string;
  tags?: readonly string[] | null;
}): PickupArea {
  const pricing = findProductPricing(product);
  if (pricing && isPickupKind(pricing.kind)) return pricing.area ?? null;
  return product.handle.startsWith('pickup-') ? 'unknown' : null;
}

/** True when the line records a served zip that matches the pickup's area. */
export function isPickupAllowed(area: string, attributes: Attributes): boolean {
  if (!Array.isArray(attributes)) return false;
  const zips = attributes.filter(
    (attribute) => attribute?.key === PICKUP_ZIP_ATTRIBUTE,
  );
  if (zips.length > 0) {
    if (zips.length !== 1) return false;
    const zip = zips[0].value;
    if (typeof zip !== 'string' || !/^\d{5}$/.test(zip)) return false;
    const match = findServiceZip(zip);
    return (
      !!match &&
      getServiceArea(match.area).status === 'served' &&
      getPickupPricing(match.area)?.area === area
    );
  }
  // Jason's dedicated, geo-targeted ads landing page intentionally skips the
  // zip check. It only sells the Colorado Springs pickup.
  return (
    area === 'colorado-springs' &&
    attributes.some(
      (attribute) =>
        attribute?.key === AD_LANDING_ATTRIBUTE && attribute.value === 'Yes',
    )
  );
}

type CartLike = {
  checkoutUrl?: string;
  lines?: {
    nodes?: ReadonlyArray<any> | null;
  } | null;
};

export function uncheckedPickupLines(cart: CartLike | null | undefined): any[] {
  const found: any[] = [];
  function visit(lines: ReadonlyArray<any> | null | undefined) {
    for (const line of lines ?? []) {
      const merchandise = line?.merchandise;
      const area =
        knownPickupArea(merchandise?.id) ??
        (merchandise?.product ? productPickupArea(merchandise.product) : null);
      if (area && !isPickupAllowed(area, line.attributes)) found.push(line);
      if (line?.lineComponents) visit(line.lineComponents);
    }
  }
  visit(cart?.lines?.nodes);
  return found;
}

const VARIANTS_QUERY = `#graphql
  query PickupGateVariants($ids: [ID!]!) {
    nodes(ids: $ids) {
      ... on ProductVariant {
        id
        product {
          handle
          tags
        }
      }
    }
  }
` as const;

/** Resolves the pickup area of each variant from Shopify itself. */
export async function resolvePickupAreas(
  storefront: Storefront,
  ids: unknown[],
): Promise<(id: unknown) => PickupArea> {
  const resolved = new Map<string, PickupArea>();
  const unique = [
    ...new Set(
      ids.filter(
        (id): id is string =>
          typeof id === 'string' &&
          id !== `gid://shopify/ProductVariant/${BAG_VARIANT_ID}`,
      ),
    ),
  ];
  if (unique.length) {
    try {
      const result = await storefront.query(VARIANTS_QUERY, {
        variables: {ids: unique},
        cache: productDataCache(storefront),
      });
      for (const node of result.nodes ?? []) {
        if (node && 'product' in node && node.product && 'id' in node) {
          resolved.set(node.id, productPickupArea(node.product));
        }
      }
    } catch (error) {
      console.error(error);
      // Don't add an unidentified item if Shopify can't tell us what it is.
      throw new Response(
        'Unable to check your cart right now. Please try again.',
        {status: 503},
      );
    }
  }
  return (id) =>
    knownPickupArea(id) ??
    (typeof id === 'string' ? (resolved.get(id) ?? null) : null);
}

/** Withhold the checkout link when a cart has a pickup without a valid zip. */
export function sanitizePickupCart<T extends CartLike | null>(cart: T): T {
  if (cart && uncheckedPickupLines(cart).length) {
    return {...cart, checkoutUrl: ''};
  }
  return cart;
}
