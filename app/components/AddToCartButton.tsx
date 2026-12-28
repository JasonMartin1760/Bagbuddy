import {type FetcherWithComponents} from 'react-router';
import {CartForm, type OptimisticCartLineInput} from '@shopify/hydrogen';

type CartFetcher = FetcherWithComponents<{
  errors?: Array<{message?: string}>;
  warnings?: Array<{code?: string; message?: string}>;
  stockBlocked?: boolean;
}>;

const STOCK_WORDS =
  /sold[ -]?out|out of stock|not enough (stock|inventory)|unavailable|no longer available/i;

export function AddToCartButton({
  analytics,
  children,
  className,
  disabled,
  lines,
  onClick,
  pendingLabel = 'Adding…',
  redirectToCheckout = false,
}: {
  analytics?: unknown;
  children: React.ReactNode;
  className?: string;
  disabled?: boolean;
  lines: Array<OptimisticCartLineInput>;
  onClick?: () => void;
  pendingLabel?: string;
  /** After adding, go straight to Shopify checkout (see routes/cart.tsx). */
  redirectToCheckout?: boolean;
}) {
  return (
    <CartForm route="/cart" inputs={{lines}} action={CartForm.ACTIONS.LinesAdd}>
      {(fetcher: CartFetcher) => {
        const busy = fetcher.state !== 'idle';
        // Never show sold-out / stock wording on our site. Stock problems are
        // left for Shopify's own checkout to explain.
        const errors =
          fetcher.data?.errors
            ?.map((error) => error.message)
            .filter((message): message is string => !!message)
            .filter((message) => !STOCK_WORDS.test(message)) ?? [];
        return (
          <>
            <input
              name="analytics"
              type="hidden"
              value={JSON.stringify(analytics)}
            />
            {redirectToCheckout ? (
              <input type="hidden" name="redirectTo" value="checkout" />
            ) : null}
            <button
              className={className}
              type="submit"
              onClick={onClick}
              disabled={!!disabled || busy || lines.length === 0}
            >
              {busy ? pendingLabel : children}
            </button>
            {errors?.length ? (
              <p className="bb-cart-error" role="alert">
                {errors.join(' ')}
              </p>
            ) : null}
          </>
        );
      }}
    </CartForm>
  );
}
