import {lazy, Suspense, useEffect, useRef, useState} from 'react';
import type {OptimisticCartLineInput} from '@shopify/hydrogen';
import {AddToCartButton} from '~/components/AddToCartButton';
import {useAside} from '~/components/Aside';
import {Link} from 'react-router';
import {DialogBack} from '~/components/bagbuddy/DialogBack';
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
const NOT_ALLOWED_ID = 'not-allowed';
const NOT_ALLOWED_HREF = `/#${NOT_ALLOWED_ID}`;

/**
 * Bag page buy box: quantity, "Buy now" and "Add to cart". Either button
 * opens a small pop-up with an optional zip
 * check (same logic as the pickup flow) and a short red note about extra
 * disposal charges. The big yellow button at the bottom goes straight on
 * (Shopify checkout for Buy now, the cart for Add to cart). Nothing is required.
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
    // Focus the pop-up itself so opening it doesn't bring up the keyboard.
    dialogRef.current?.focus({preventScroll: true});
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
  // Go through our own site's cart permalink route (/cart/<variant>:<qty>),
  // which creates the cart with the Storefront API and redirects to Shopify
  // checkout. Shopify's checkout then shows that the bag isn't available.
  const shopifyCartPermalink = variant
    ? `/cart/${variant.id.split('/').pop()}:${quantity}`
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
      {/* The zip check is optional; the main button follows all content. */}
      <dialog
        ref={dialogRef}
        className="bb-bag-sheet"
        aria-label={mode === 'checkout' ? 'Checkout' : 'Add to cart'}
        tabIndex={-1}
      >
        <div className="bb-bag-sheet__inner">
          <div className="bb-bag-sheet__card bb-bag-sheet__card--zip">
            {showZip ? (
              <Suspense fallback={null}>
                <ZipChecker
                  heading="Would you like to confirm we serve your area?"
                  variant="inline"
                />
              </Suspense>
            ) : null}
          </div>
          <div className="bb-bag-sheet__card bb-bag-sheet__card--charges">
            <p className="bb-bag-sheet__note">
              Some items have extra disposal charges, such as mattresses and
              large electronics.
            </p>
            <a
              className="bb-btn bb-btn--outline bb-not-allowed-btn bb-bag-sheet__allowed"
              href={NOT_ALLOWED_HREF}
              onClick={(event) => {
                // Same page: close the sheet and scroll to the Not Allowed
                // list, as in the booking flow. Otherwise follow the link home.
                const target = document.getElementById(NOT_ALLOWED_ID);
                if (!target) return;
                event.preventDefault();
                dialogRef.current?.close();
                const details = target.closest('details');
                if (details) details.open = true;
                target.scrollIntoView({behavior: 'smooth', block: 'start'});
              }}
            >
              See what&rsquo;s not allowed
            </a>
          </div>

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
              {mode === 'checkout' ? 'Continue to checkout' : 'Add to cart'}
            </AddToCartButton>
          ) : (
            // Shopify inventory is 0, so the Storefront cart can't add it.
            // Send the shopper through our site's cart link to Shopify
            // checkout with the bag instead.
            <a
              className="bb-btn bb-btn--yellow bb-btn--lg bb-bag-sheet__go"
              href={shopifyCartPermalink ?? undefined}
              aria-disabled={!hasVariant}
            >
              {mode === 'checkout' ? 'Continue to checkout' : 'Add to cart'}
            </a>
          )}
          <DialogBack onClick={() => dialogRef.current?.close()} />
        </div>
      </dialog>
    </div>
  );
}
