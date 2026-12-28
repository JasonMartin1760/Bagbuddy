/** Line attribute key shown on the pickup line in the Shopify order. */
export const DRIVER_NOTES_KEY = 'Notes for the driver';

const MAX_NOTES_LENGTH = 250;

/** Cart line attributes for the optional driver notes (none if left blank). */
export function driverNotesAttributes(
  notes: string,
): Array<{key: string; value: string}> {
  const value = notes.trim();
  return value ? [{key: DRIVER_NOTES_KEY, value}] : [];
}

/**
 * Optional "Notes for the driver" box for the pickup booking steps, e.g.
 * where on the property the bag sits. Shopify checkout has no notes box, so
 * it's saved as a line attribute on the pickup line.
 */
export function DriverNotesField({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (next: string) => void;
}) {
  return (
    <div className="bb-driver-notes">
      <label htmlFor={id}>Notes for the driver (optional)</label>
      <textarea
        id={id}
        rows={2}
        maxLength={MAX_NOTES_LENGTH}
        placeholder="e.g. bag is on the driveway left of the garage"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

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
