import {useId, useRef, useState} from 'react';
import type {OptimisticCartLineInput} from '@shopify/hydrogen';
import {AddToCartButton} from '~/components/AddToCartButton';
import {
  BookingLastCheck,
  BookingQuestion,
} from '~/components/bagbuddy/BookingDialogSteps';
import {ADDITIONAL_FEES, formatUsd} from '~/config/pricing';
import type {FeeVariant} from '~/lib/feeVariants';
import {CHECKOUT_ADDRESS_ATTRIBUTE} from '~/components/bagbuddy/DriverNotes';

type MainVariant = {
  id: string;
  availableForSale: boolean;
  selectedVariant?: OptimisticCartLineInput['selectedVariant'];
};

const MAX_PER_FEE = 10;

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
 *   3. "One last check" (required hazmat checkbox) -> Continue to checkout
 * Adds the pickup and any fee lines to the cart and goes straight to Shopify
 * checkout. The pickup line records "Add-on items reviewed" and "No hazardous
 * materials confirmed", same as the older fees step.
 */
export function PickupSteps({
  mainVariant,
  zip,
  feeVariants,
  afterStart,
}: {
  mainVariant: MainVariant;
  /** Zip checked by the booking page; verified again by the cart action. */
  zip?: string;
  feeVariants: readonly FeeVariant[];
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
          <BookingQuestion
            titleId={titleId}
            eyebrow="Step 2 of 3"
            onYes={() => {
              setHasExtras(true);
              setScreen('fees');
            }}
            onNo={() => {
              setHasExtras(false);
              setQuantities({});
              setScreen('check');
            }}
            onBack={() => dialogRef.current?.close()}
          />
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
              className="bb-dialog-back"
              onClick={() => setScreen('ask')}
            >
              Back
            </button>
          </div>
        ) : (
          <BookingLastCheck
            titleId={titleId}
            hazardId={hazardId}
            eyebrow="Step 3 of 3"
            checked={noHazards}
            onCheckedChange={setNoHazards}
            checkout={
              <AddToCartButton
                className="bb-btn bb-btn--yellow bb-btn--lg"
                disabled={!noHazards || !zip}
                lines={lines}
                redirectToCheckout
                pendingLabel="Sending you to checkout…"
              >
                Continue to checkout
              </AddToCartButton>
            }
            onNotAllowed={() => dialogRef.current?.close()}
            onBack={() => setScreen(hasExtras === true ? 'fees' : 'ask')}
          />
        )}
      </dialog>
    </div>
  );
}
