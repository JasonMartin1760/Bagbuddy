import {useLoaderData, data, type HeadersFunction} from 'react-router';
import type {Route} from './+types/cart';
import type {CartQueryDataReturn} from '@shopify/hydrogen';
import {CartForm} from '@shopify/hydrogen';
import {CartMain} from '~/components/CartMain';
import {pageTitle} from '~/config/site';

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
    case CartForm.ACTIONS.LinesAdd:
      result = await cart.addLines(inputs.lines);
      break;
    case CartForm.ACTIONS.LinesUpdate:
      result = await cart.updateLines(inputs.lines);
      break;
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
  // Treat that as a block so buy-now doesn't send the shopper to checkout.
  const stockBlocked =
    Array.isArray(warnings) &&
    warnings.some(
      (warning) =>
        warning.code === 'MERCHANDISE_OUT_OF_STOCK' ||
        warning.code === 'MERCHANDISE_NOT_ENOUGH_STOCK',
    );
  const hasCartErrors =
    (Array.isArray(errors) && errors.length > 0) || stockBlocked;

  // Buy-now: after adding lines, send the shopper to Shopify checkout
  // for the updated cart (used by the dumpster-bag pickup landing page).
  if (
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
      cart: cartResult,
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
  return await cart.get();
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
