/**
 * Always-on line attribute for pickup lines. It has no leading underscore,
 * so Shopify checkout shows it in the order summary under the pickup item,
 * telling the customer what the checkout "Address" is for.
 */
export const CHECKOUT_ADDRESS_ATTRIBUTE = {
  key: 'Address at checkout',
  value: 'Enter where your bag is for pickup',
} as const;

/** Shown on our site (last booking step and cart) next to a pickup. */
export const CHECKOUT_ADDRESS_NOTE =
  'At checkout, enter the address where your bag is.';

/** True when a cart line is a pickup service (by product handle). */
export function isPickupHandle(handle: string | null | undefined): boolean {
  return !!handle && handle.startsWith('pickup-');
}

/**
 * Always-on line attribute for the dumpster bag purchase line, shown in
 * Shopify checkout's order summary under the bag.
 */
export const BAG_CHECKOUT_ADDRESS_ATTRIBUTE = {
  key: 'Address at checkout',
  value: 'Where to ship your bag',
} as const;
