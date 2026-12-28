import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import type {OptimisticCartLineInput} from '@shopify/hydrogen';
import {AddToCartButton} from '~/components/AddToCartButton';
import {useAside} from '~/components/Aside';
import {Link, useRouteLoaderData} from 'react-router';
import type {RootLoader} from '~/root';
import {formatUsd} from '~/config/pricing';
import {BOOK_PICKUP_PATH, SITE} from '~/config/site';
import {BAG_CHECKOUT_ADDRESS_ATTRIBUTE} from '~/components/bagbuddy/DriverNotes';

// The optional zip check only shows inside the bag sheet, so its code loads
// after the page is up (or when the sheet opens), not with the page.
const ZipChecker = lazy(() =>
  import('~/components/bagbuddy/ZipChecker').then((m) => ({
    default: m.ZipChecker,
  })),
);

const MAX_BAGS = 10;
const ALLOWED_ID = 'allowed';
const ALLOWED_HREF = `/#${ALLOWED_ID}`;

/**
 * Bag page buy box: quantity, "Buy now" and "Add to cart". Either button
 * opens a small sheet: the big yellow button that goes straight on (Shopify
 * checkout for Buy now, the cart for Add to cart), an optional one-line zip
 * check (same logic as the pickup flow) and a short red note about extra
 * disposal charges. Nothing is required.
 */
export function BagBuyBox({
  variant,
  unitPrice,
}: {
  variant:
    | (NonNullable<OptimisticCartLineInput['selectedVariant']> & {
        id: string;
        availableForSale: boolean;
      })
    | null
    | undefined;
  unitPrice: number | null;
}) {
  const {open} = useAside();
  const rootData = useRouteLoaderData<RootLoader>('root');
  const [quantity, setQuantity] = useState(1);
  const [mode, setMode] = useState<'checkout' | 'cart'>('checkout');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [showZip, setShowZip] = useState(false);

  // Mount the (hidden) zip check once the page is idle after load.
  useEffect(() => {
    if (showZip) return;
    const show = () => setShowZip(true);
    if ('requestIdleCallback' in window) {
      const id = window.requestIdleCallback(show, {timeout: 3000});
      return () => window.cancelIdleCallback(id);
    }
    const id = setTimeout(show, 1);
    return () => clearTimeout(id);
  }, [showZip]);

  function openStep(next: 'checkout' | 'cart') {
    setMode(next);
    setShowZip(true);
    dialogRef.current?.showModal();
  }
  if (SITE.bagsComingSoon) {
    return (
      <div className="product-form bb-buybox bb-buybox--coming-soon">
        <div className="bb-buybox__actions">
          <button
            type="button"
            className="bb-btn bb-btn--lg bb-buybox__coming-soon"
            disabled
          >
            Coming soon
          </button>
        </div>
        <div className="bb-notice bb-buybox__notice" role="status">
          <p>
            <strong>Bags coming soon — pickup available now.</strong> Already
            have a filled dumpster bag? Book your crane-truck pickup today.
          </p>
          <Link
            className="bb-btn bb-btn--yellow bb-btn--lg"
            to={BOOK_PICKUP_PATH}
          >
            Schedule Bag Pickup
          </Link>
        </div>
      </div>
    );
  }

  // Bags are shown as a normal product even when Shopify inventory is 0
  // (inventory 0 is how bag orders are held). If the bag can't be added, the
  // shopper still goes on to Shopify checkout through a cart permalink, and
  // Shopify's own checkout shows that the bag isn't available.
  const hasVariant = !!variant;
  const canAdd = !!variant?.availableForSale;
  const checkoutDomain = (
    rootData?.checkoutDomain || 'ubfvrt-e0.myshopify.com'
  ).replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  const shopifyCartPermalink = variant
    ? `https://${checkoutDomain}/cart/${variant.id.split('/').pop()}:${quantity}`
    : null;

  const lines: OptimisticCartLineInput[] = variant
    ? [
        {
          merchandiseId: variant.id,
          quantity,
          selectedVariant: variant,
          attributes: [BAG_CHECKOUT_ADDRESS_ATTRIBUTE],
        },
      ]
    : [];
  const total =
    unitPrice !== null ? ` · ${formatUsd(unitPrice * quantity)}` : '';

  return (
    <div className="product-form bb-buybox">
      <div className="bb-buybox__qty-row">
        <span className="bb-buybox__qty-label" id="bag-qty-label">
          Quantity
        </span>
        <div
          className="bb-qty bb-qty--light"
          role="group"
          aria-labelledby="bag-qty-label"
        >
          <button
            type="button"
            aria-label="Remove one bag"
            disabled={!hasVariant || quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          >
            −
          </button>
          <span aria-live="polite">{quantity}</span>
          <button
            type="button"
            aria-label="Add one bag"
            disabled={!hasVariant || quantity >= MAX_BAGS}
            onClick={() => setQuantity((q) => Math.min(MAX_BAGS, q + 1))}
          >
            +
          </button>
        </div>
      </div>
      <div className="bb-buybox__actions">
        <button
          type="button"
          className="bb-btn bb-btn--yellow bb-btn--lg bb-buybox__buy"
          disabled={!hasVariant}
          onClick={() => openStep('checkout')}
        >
          {`Buy now${total}`}
        </button>
        <button
          type="button"
          className="bb-btn bb-btn--outline bb-btn--lg bb-buybox__add"
          disabled={!hasVariant}
          onClick={() => openStep('cart')}
        >
          Add to cart
        </button>
      </div>
      {/* Compact sheet: the yellow button comes first so it's visible right
          away (and above the iOS keyboard); the zip check is optional. */}
      <dialog
        ref={dialogRef}
        className="bb-bag-sheet"
        aria-label={mode === 'checkout' ? 'Checkout' : 'Add to cart'}
      >
        <div className="bb-bag-sheet__inner">
          <button
            type="button"
            className="bb-bag-sheet__x"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
          >
            ×
          </button>
          {canAdd ? (
            <AddToCartButton
              className="bb-btn bb-btn--yellow bb-btn--lg bb-bag-sheet__go"
              disabled={!hasVariant}
              lines={lines}
              redirectToCheckout={mode === 'checkout'}
              pendingLabel={
                mode === 'checkout' ? 'Going to checkout…' : 'Adding…'
              }
              onClick={() => {
                if (mode === 'cart') {
                  dialogRef.current?.close();
                  open('cart');
                }
              }}
            >
              {mode === 'checkout' ? 'Skip to checkout' : 'Skip and add to cart'}
            </AddToCartButton>
          ) : (
            // Shopify inventory is 0, so the Storefront cart can't add it.
            // Send the shopper to Shopify checkout with the bag instead.
            <a
              className="bb-btn bb-btn--yellow bb-btn--lg bb-bag-sheet__go"
              href={shopifyCartPermalink ?? undefined}
              aria-disabled={!hasVariant}
            >
              {mode === 'checkout' ? 'Skip to checkout' : 'Skip and add to cart'}
            </a>
          )}
          {showZip ? (
            <Suspense fallback={null}>
              <ZipChecker
                heading="Want to make sure we serve your area before buying a bag?"
                variant="inline"
              />
            </Suspense>
          ) : null}
          <p className="bb-bag-sheet__note">
            Some items have extra disposal charges, such as mattresses and large
            electronics.
          </p>
          <a
            className="bb-bag-sheet__allowed"
            href={ALLOWED_HREF}
            onClick={(event) => {
              // The bag page has the allowed / not-allowed lists below; close
              // the sheet and scroll there. Otherwise follow the link home.
              const target = document.getElementById(ALLOWED_ID);
              if (!target) return;
              event.preventDefault();
              dialogRef.current?.close();
              target.scrollIntoView({behavior: 'smooth', block: 'start'});
            }}
          >
            See what&rsquo;s allowed
          </a>
        </div>
      </dialog>
    </div>
  );
}
