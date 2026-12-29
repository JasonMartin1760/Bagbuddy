/** Quiet, text-only way to leave a booking pop-up or return to the last step. */
export function DialogBack({onClick}: {onClick: () => void}) {
  return (
    <button type="button" className="bb-dialog-back" onClick={onClick}>
      Back
    </button>
  );
}
