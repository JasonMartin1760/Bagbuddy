import {useId, useRef, useState} from 'react';
import type {OptimisticCartLineInput} from '@shopify/hydrogen';
import {AddToCartButton} from '~/components/AddToCartButton';
import {ADDITIONAL_FEES, formatUsd} from '~/config/pricing';
import type {FeeVariant} from '~/lib/feeVariants';
import {CHECKOUT_ADDRESS_ATTRIBUTE} from '~/components/bagbuddy/DriverNotes';

type MainVariant = {
  id: string;
  availableForSale: boolean;
  selectedVariant?: OptimisticCartLineInput['selectedVariant'];
};

const MAX_PER_FEE = 10;
const NOT_ALLOWED_ID = 'not-allowed';
const NOT_ALLOWED_HREF = `/#${NOT_ALLOWED_ID}`;

/** Short fee labels for the pickup flow (prices come from pricing.ts). */
const SHORT_FEE_LABEL: Record<string, string> = {
  'electronics-addon': 'TV / large electronic',
  'mattress-addon': 'Mattress / box spring',
};

/**
 * Pickup flow on /book-pickup, screens 2 and 3 (screen 1 is the zip check on
 * the page). One pop-up, one job per screen:
 *   2a. Yes/no question about extra-charge items (TV, large electronic,
 *       mattress, box spring). Yes -> 2b, No -> 3 with no fees.
 *   2b. "Anything extra in the bag?" (fee quantities) -> Continue
 *   3. "One last check" (required hazmat checkbox + total) -> Go to checkout
 * Adds the pickup and any fee lines to the cart and goes straight to Shopify
 * checkout. The pickup line records "Add-on items reviewed" and "No hazardous
 * materials confirmed", same as the older fees step.
 */
export function PickupSteps({
  mainVariant,
  zip,
  feeVariants,
  pickupPrice,
  afterStart,
}: {
  mainVariant: MainVariant;
  /** Zip checked by the booking page; verified again by the cart action. */
  zip?: string;
  feeVariants: readonly FeeVariant[];
  /** Area pickup price shown in the total line. */
  pickupPrice: number | null;
  /** Shown directly below the Continue button (specific-day contact). */
  afterStart?: React.ReactNode;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const hazardId = useId();
  const [screen, setScreen] = useState<'ask' | 'fees' | 'check'>('ask');
  // Whether the shopper said yes to extra-charge items (null until answered).
  const [hasExtras, setHasExtras] = useState<boolean | null>(null);
  const [noHazards, setNoHazards] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>({});

  function open() {
    setScreen('ask');
    setHasExtras(null);
    setQuantities({});
    setNoHazards(false);
    dialogRef.current?.showModal();
  }

  function setQuantity(id: string, next: number) {
    setQuantities((current) => ({
      ...current,
      [id]: Math.max(0, Math.min(MAX_PER_FEE, next)),
    }));
  }

  const fees = ADDITIONAL_FEES.map((fee) => {
    const variant = feeVariants.find((v) => v.kind === fee.kind);
    const qty = variant ? (quantities[variant.id] ?? 0) : 0;
    return {fee, variant, qty};
  });
  // Fees only count when the shopper said yes to extra-charge items.
  const extras =
    hasExtras === true
      ? fees.reduce((sum, {fee, qty}) => sum + (fee.price ?? 0) * qty, 0)
      : 0;

  const lines: OptimisticCartLineInput[] = [
    {
      merchandiseId: mainVariant.id,
      quantity: 1,
      ...(mainVariant.selectedVariant
        ? {selectedVariant: mainVariant.selectedVariant}
        : {}),
      attributes: [
        ...(zip ? [{key: '_Pickup zip code', value: zip}] : []),
        {key: 'Add-on items reviewed', value: 'Yes'},
        {key: 'No hazardous materials confirmed', value: 'Yes'},
        CHECKOUT_ADDRESS_ATTRIBUTE,
      ],
    },
    ...(hasExtras === true ? fees : [])
      .filter(({variant, qty}) => variant && qty > 0)
      .map(({variant, qty}) => ({
        merchandiseId: variant!.id,
        quantity: qty,
      })),
  ];

  return (
    <div className="product-form bb-buy">
      <button
        type="button"
        className="bb-btn bb-btn--yellow bb-btn--lg bb-buy__start"
        onClick={open}
      >
        Continue
      </button>
      {afterStart ?? null}

      <dialog
        ref={dialogRef}
        className="bb-fees-step bb-pickup-steps"
        aria-labelledby={titleId}
        onClose={() => setNoHazards(false)}
      >
        {screen === 'ask' ? (
          <div className="bb-fees-step__inner">
            <p className="bb-fees-step__eyebrow">Step 2 of 3</p>
            <p className="bb-fees-step__extra-note">
              Some items have extra charges, such as TVs, mattresses and box
              springs.
            </p>
            <h2 id={titleId} className="bb-fees-step__title">
              Is there a TV, large electronic item, mattress or box spring in
              your dumpster bag?
            </h2>
            <div className="bb-fees-step__yesno">
              <button
                type="button"
                className="bb-btn bb-btn--yellow bb-btn--lg"
                onClick={() => {
                  setHasExtras(true);
                  setScreen('fees');
                }}
              >
                Yes
              </button>
              <button
                type="button"
                className="bb-btn bb-btn--outline bb-btn--lg"
                onClick={() => {
                  setHasExtras(false);
                  setQuantities({});
                  setScreen('check');
                }}
              >
                No
              </button>
            </div>
            <button
              type="button"
              className="bb-pickup-steps__back"
              onClick={() => dialogRef.current?.close()}
            >
              Back
            </button>
          </div>
        ) : screen === 'fees' ? (
          <div className="bb-fees-step__inner">
            <p className="bb-fees-step__eyebrow">Step 2 of 3</p>
            <h2 id={titleId} className="bb-fees-step__title">
              Anything extra in the bag?
            </h2>
            <p>Only if it applies. Most bags have none.</p>
            <ul className="bb-fees-step__list">
              {fees.map(({fee, variant, qty}) => {
                const label = SHORT_FEE_LABEL[fee.kind] ?? fee.label;
                return (
                  <li key={fee.kind} className="bb-fees-step__item">
                    <div>
                      <strong className="bb-fees-step__label">{label}</strong>
                      <span className="bb-fees-step__price">
                        {fee.price !== null
                          ? `${formatUsd(fee.price)} each`
                          : '—'}
                      </span>
                    </div>
                    {variant?.availableForSale ? (
                      <div
                        className="bb-qty"
                        role="group"
                        aria-label={`${label} quantity`}
                      >
                        <button
                          type="button"
                          aria-label={`Remove one ${label}`}
                          disabled={qty === 0}
                          onClick={() => setQuantity(variant.id, qty - 1)}
                        >
                          −
                        </button>
                        <span aria-live="polite">{qty}</span>
                        <button
                          type="button"
                          aria-label={`Add one ${label}`}
                          disabled={qty >= MAX_PER_FEE}
                          onClick={() => setQuantity(variant.id, qty + 1)}
                        >
                          +
                        </button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <div className="bb-fees-step__actions">
              <button
                type="button"
                className="bb-btn bb-btn--yellow bb-btn--lg"
                onClick={() => setScreen('check')}
              >
                Continue
              </button>
            </div>
            <button
              type="button"
              className="bb-pickup-steps__back"
              onClick={() => setScreen('ask')}
            >
              Back
            </button>
          </div>
        ) : (
          <div className="bb-fees-step__inner">
            <p className="bb-fees-step__eyebrow">Step 3 of 3</p>
            <h2 id={titleId} className="bb-fees-step__title">
              One last check
            </h2>
            <label className="bb-fees-step__ack" htmlFor={hazardId}>
              <input
                id={hazardId}
                type="checkbox"
                checked={noHazards}
                onChange={(event) => setNoHazards(event.target.checked)}
              />
              <span>The dumpster bag has no hazardous materials in it.</span>
            </label>
            <p className="bb-pickup-steps__allowed">
              <a
                className="bb-btn bb-btn--outline bb-not-allowed-btn"
                href={NOT_ALLOWED_HREF}
                onClick={() => dialogRef.current?.close()}
              >
                See what&rsquo;s not allowed
              </a>
            </p>
            {pickupPrice !== null ? (
              <p className="bb-pickup-steps__total">
                Pickup {formatUsd(pickupPrice)} + extras {formatUsd(extras)} ={' '}
                <strong>{formatUsd(pickupPrice + extras)}</strong>
              </p>
            ) : null}
            <div className="bb-fees-step__actions">
              <AddToCartButton
                className="bb-btn bb-btn--yellow bb-btn--lg"
                disabled={!noHazards || !zip}
                lines={lines}
                redirectToCheckout
                pendingLabel="Sending you to checkout…"
              >
                Go to checkout
              </AddToCartButton>
            </div>
            <button
              type="button"
              className="bb-pickup-steps__back"
              onClick={() => setScreen(hasExtras === true ? 'fees' : 'ask')}
            >
              Back
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
