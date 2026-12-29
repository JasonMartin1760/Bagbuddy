import type {CartApiQueryFragment} from 'storefrontapi.generated';
import {Link} from 'react-router';
import {useAside} from '~/components/Aside';
import {BOOK_PICKUP_PATH} from '~/config/site';
import {findProductPricing, isPickupKind} from '~/config/pricing';
import type {CartLayout} from '~/components/CartMain';
import {Money, type OptimisticCart} from '@shopify/hydrogen';

type CartSummaryProps = {
  cart: OptimisticCart<CartApiQueryFragment | null>;
  layout: CartLayout;
};

/**
 * Cart totals and checkout link. Bag Buddy doesn't take discount codes, so
 * the template's discount-code and gift-card code boxes were removed.
 */
export function CartSummary({cart, layout}: CartSummaryProps) {
  const {close} = useAside();
  const className =
    layout === 'page' ? 'cart-summary-page' : 'cart-summary-aside';

  return (
    <div aria-labelledby="cart-summary" className={className}>
      <dl className="cart-subtotal">
        <dt>Subtotal</dt>
        <dd>
          {cart?.cost?.subtotalAmount?.amount ? (
            <Money data={cart?.cost?.subtotalAmount} />
          ) : (
            '-'
          )}
        </dd>
      </dl>
      {cart?.lines?.nodes?.some(isPickupLine) &&
      (cart.lines.nodes.some(needsZipCheck) ||
        (!cart.checkoutUrl && !cart.isOptimistic)) ? (
        <div className="bb-cart-checkout">
          <p>Please confirm we serve your area before booking a pickup.</p>
          <Link
            className="bb-btn bb-btn--yellow bb-btn--lg"
            to={BOOK_PICKUP_PATH}
            onClick={() => {
              if (layout === 'aside') close();
            }}
          >
            Schedule pickup
          </Link>
        </div>
      ) : (
        <CartCheckoutActions checkoutUrl={cart?.checkoutUrl} />
      )}
    </div>
  );
}

function isOwnPickup(line: any): boolean {
  const merchandise = line?.merchandise;
  const handle = merchandise?.product?.handle ?? '';
  const pricing = findProductPricing({handle});
  return (
    !!(pricing && isPickupKind(pricing.kind)) ||
    handle.startsWith('pickup-') ||
    [
      'gid://shopify/ProductVariant/51745051017319',
      'gid://shopify/ProductVariant/51745051115623',
    ].includes(merchandise?.id)
  );
}

function isPickupLine(line: any): boolean {
  return isOwnPickup(line) || !!line?.lineComponents?.some(isPickupLine);
}

// The server verifies that the recorded zip matches the pickup's area and
// withholds the checkout URL if it doesn't. This also spots old cart lines.
function needsZipCheck(line: any): boolean {
  if (isOwnPickup(line)) {
    const attributes: Array<{key: string; value?: string | null}> =
      line.attributes ?? [];
    const checked = attributes.some(
      (attribute) =>
        (attribute.key === '_Pickup zip code' && !!attribute.value) ||
        (attribute.key === '_Ad landing page' &&
          attribute.value === 'Yes' &&
          line.merchandise?.product?.handle === 'pickup-colorado-springs'),
    );
    if (!checked) return true;
  }
  return !!line?.lineComponents?.some(needsZipCheck);
}

function CartCheckoutActions({checkoutUrl}: {checkoutUrl?: string}) {
  if (!checkoutUrl) return null;

  return (
    <div className="bb-cart-checkout">
      <a
        className="bb-btn bb-btn--yellow bb-btn--lg"
        href={checkoutUrl}
        target="_self"
      >
        Checkout
      </a>
    </div>
  );
}
