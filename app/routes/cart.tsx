import {
  useLoaderData,
  data,
  redirect,
  type HeadersFunction,
} from 'react-router';
import type {Route} from './+types/cart';
import type {CartQueryDataReturn} from '@shopify/hydrogen';
import {CartForm} from '@shopify/hydrogen';
import {CartMain} from '~/components/CartMain';
import {BOOK_PICKUP_PATH, pageTitle} from '~/config/site';
import {
  isPickupAllowed,
  knownPickupArea,
  productPickupArea,
  resolvePickupAreas,
  sanitizePickupCart,
  uncheckedPickupLines,
} from '~/lib/pickupZipGate.server';

export const meta: Route.MetaFunction = () => {
  return [{title: pageTitle('Cart')}];
};

export const headers: HeadersFunction = ({actionHeaders}) => actionHeaders;

export async function action({request, context}: Route.ActionArgs) {
  const {cart} = context;

  const formData = await request.formData();

  const {action, inputs} = CartForm.getFormInput(formData);

  if (!action) {
    throw new Error('No action provided');
  }

  let status = 200;
  let result: CartQueryDataReturn;

  switch (action) {
    case CartForm.ACTIONS.LinesAdd: {
      const lines = inputs.lines ?? [];
      const areaOf = await resolvePickupAreas(
        context.storefront,
        lines.map((line) => line.merchandiseId),
      );
      let addingPickup = false;
      for (const line of lines) {
        const area = areaOf(line.merchandiseId);
        if (area) {
          addingPickup = true;
          if (!isPickupAllowed(area, line.attributes)) {
            return redirect(BOOK_PICKUP_PATH, 303);
          }
        }
      }
      // Starting a new pickup booking replaces any pickup left in an older
      // cart that never went through the zip check.
      if (addingPickup && cart.getCartId()) {
        const existing = await cart.get();
        const stale = uncheckedPickupLines(existing).map((line) => line.id);
        if (stale.length) await cart.removeLines(stale);
      }
      result = await cart.addLines(inputs.lines);
      break;
    }
    case CartForm.ACTIONS.LinesUpdate: {
      const current = await cart.get();
      const updates = inputs.lines ?? [];
      const changedIds = updates
        .map((line) => line.merchandiseId)
        .filter((id): id is string => typeof id === 'string');
      const areaOf = changedIds.length
        ? await resolvePickupAreas(context.storefront, changedIds)
        : (id: unknown) => knownPickupArea(id);
      const existingLines: any[] = (current?.lines.nodes ?? []).flatMap(
        (line: any) => [line, ...(line.lineComponents ?? [])],
      );
      for (const update of updates) {
        const existing = existingLines.find((line) => line.id === update.id);
        const area =
          update.merchandiseId != null
            ? areaOf(update.merchandiseId)
            : existing
              ? (knownPickupArea(existing.merchandise?.id) ??
                (existing.merchandise?.product
                  ? productPickupArea(existing.merchandise.product)
                  : null))
              : null;
        const attributes =
          update.attributes != null ? update.attributes : existing?.attributes;
        if (area && !isPickupAllowed(area, attributes)) {
          return redirect(BOOK_PICKUP_PATH, 303);
        }
      }
      result = await cart.updateLines(inputs.lines);
      break;
    }
    case CartForm.ACTIONS.LinesRemove:
      result = await cart.removeLines(inputs.lineIds);
      break;
    case CartForm.ACTIONS.DiscountCodesUpdate: {
      // Bag Buddy doesn't take discount codes on the storefront (Jason's
      // call): any update just clears codes from the cart.
      result = await cart.updateDiscountCodes([]);
      break;
    }
    case CartForm.ACTIONS.GiftCardCodesAdd: {
      const formGiftCardCode = inputs.giftCardCode;

      const giftCardCodes = (
        formGiftCardCode ? [formGiftCardCode] : []
      ) as string[];

      result = await cart.addGiftCardCodes(giftCardCodes);
      break;
    }
    case CartForm.ACTIONS.GiftCardCodesRemove: {
      const appliedGiftCardIds = inputs.giftCardCodes as string[];
      result = await cart.removeGiftCardCodes(appliedGiftCardIds);
      break;
    }
    case CartForm.ACTIONS.BuyerIdentityUpdate: {
      result = await cart.updateBuyerIdentity({
        ...inputs.buyerIdentity,
      });
      break;
    }
    default:
      throw new Error(`${action} cart action is not defined`);
  }

  const cartId = result?.cart?.id;
  const headers = cartId ? cart.setCartId(result.cart.id) : new Headers();
  const {cart: cartResult, errors, warnings} = result;

  const redirectTo = formData.get('redirectTo') ?? null;
  const checkoutUrl = cartResult?.checkoutUrl;
  // Shopify reports an out-of-stock add as a warning (and may drop the line).
  const stockBlocked =
    Array.isArray(warnings) &&
    warnings.some(
      (warning) =>
        warning.code === 'MERCHANDISE_OUT_OF_STOCK' ||
        warning.code === 'MERCHANDISE_NOT_ENOUGH_STOCK',
    );
  const hasCartErrors = Array.isArray(errors) && errors.length > 0;

  // Cart mutations return only a minimal cart, so read the full cart before
  // sending the shopper to checkout.
  let needsZipCheck = uncheckedPickupLines(cartResult).length > 0;
  if (redirectTo === 'checkout' && cartResult && !needsZipCheck) {
    const current = await cart.get();
    needsZipCheck = !current || uncheckedPickupLines(current).length > 0;
  }

  // Buy-now: after adding lines, send the shopper to Shopify checkout
  // for the updated cart (used by the dumpster-bag pickup landing page).
  if (redirectTo === 'checkout' && needsZipCheck) {
    // Show the cart so the shopper can remove the unchecked pickup or start
    // a new booking through the zip check.
    status = 303;
    headers.set('Location', '/cart');
  } else if (
    redirectTo === 'checkout' &&
    typeof checkoutUrl === 'string' &&
    checkoutUrl.length > 0 &&
    !hasCartErrors
  ) {
    status = 303;
    headers.set('Location', checkoutUrl);
  } else if (typeof redirectTo === 'string' && redirectTo !== 'checkout') {
    status = 303;
    headers.set('Location', redirectTo);
  }

  return data(
    {
      cart: sanitizePickupCart(cartResult),
      errors,
      warnings,
      stockBlocked,
      analytics: {
        cartId,
      },
    },
    {status, headers},
  );
}

export async function loader({context}: Route.LoaderArgs) {
  const {cart} = context;
  return sanitizePickupCart(await cart.get());
}

export default function Cart() {
  const cart = useLoaderData<typeof loader>();

  return (
    <div className="cart">
      <h1>Cart</h1>
      <CartMain layout="page" cart={cart} />
    </div>
  );
}
