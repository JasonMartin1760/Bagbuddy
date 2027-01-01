import type {MouseEventHandler, ReactNode} from 'react';
import {DialogBack} from '~/components/bagbuddy/DialogBack';

export const REFUND_NOTE =
  'Full refund if you cancel before the truck arrives.';

/** Readable extra-charge question shared by the home and landing booking flows. */
export function BookingQuestion({
  titleId,
  eyebrow,
  onYes,
  onNo,
  onBack,
}: {
  titleId: string;
  eyebrow?: string;
  onYes: () => void;
  onNo: () => void;
  onBack: () => void;
}) {
  return (
    <div className="bb-fees-step__inner">
      {eyebrow ? <p className="bb-fees-step__eyebrow">{eyebrow}</p> : null}
      <h2 id={titleId} className="bb-fees-step__title bb-fees-step__question">
        Is there a TV, large electronic item, mattress or box spring in the
        dumpster bag?
      </h2>
      <div className="bb-fees-step__yesno">
        <button
          type="button"
          className="bb-btn bb-btn--yellow bb-btn--lg"
          onClick={onYes}
        >
          Yes
        </button>
        <button
          type="button"
          className="bb-btn bb-btn--outline bb-btn--lg"
          onClick={onNo}
        >
          No
        </button>
      </div>
      <DialogBack onClick={onBack} />
    </div>
  );
}

/** Final confirmation shared by the home and landing booking flows. */
export function BookingLastCheck({
  titleId,
  hazardId,
  eyebrow,
  checked,
  onCheckedChange,
  checkout,
  onNotAllowed,
  hint,
  onBack,
}: {
  titleId: string;
  hazardId: string;
  eyebrow?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  checkout: ReactNode;
  onNotAllowed: MouseEventHandler<HTMLAnchorElement>;
  hint?: ReactNode;
  onBack: () => void;
}) {
  return (
    <div className="bb-fees-step__inner bb-fees-step__inner--check">
      {eyebrow ? <p className="bb-fees-step__eyebrow">{eyebrow}</p> : null}
      <h2 id={titleId} className="bb-fees-step__title">
        One last check
      </h2>
      <label
        className="bb-fees-step__ack bb-fees-step__ack--centered"
        htmlFor={hazardId}
      >
        <input
          id={hazardId}
          type="checkbox"
          checked={checked}
          onChange={(event) => onCheckedChange(event.target.checked)}
        />
        <span>The dumpster bag has no hazardous materials in it.</span>
      </label>
      <p className="bb-fees-step__refund">{REFUND_NOTE}</p>
      <div className="bb-fees-step__actions">{checkout}</div>
      <p className="bb-pickup-steps__allowed">
        <a
          className="bb-btn bb-btn--outline bb-not-allowed-btn"
          href="/#not-allowed"
          onClick={onNotAllowed}
        >
          See what&rsquo;s not allowed
        </a>
      </p>
      {hint}
      <DialogBack onClick={onBack} />
    </div>
  );
}
