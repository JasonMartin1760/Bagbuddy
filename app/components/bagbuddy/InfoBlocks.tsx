import {useId} from 'react';
import {ADDITIONAL_FEES, formatUsd} from '~/config/pricing';
import {ALLOWED} from '~/data/content';

/**
 * Allowed (green), Allowed with conditions (yellow) and Not Allowed (red)
 * lists.
 */
export function AllowedLists({
  headingLevel = 'h3',
  notAllowed = ALLOWED.notAllowed,
}: {
  headingLevel?: 'h3' | 'h4';
  notAllowed?: readonly string[];
}) {
  const Heading = headingLevel;
  return (
    <div className="bb-allowed">
      <div className="bb-allowed__col bb-allowed__col--yes">
        <Heading>Allowed</Heading>
        <ul>
          {ALLOWED.allowed.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="bb-allowed__col bb-allowed__col--maybe">
        <Heading>Allowed with conditions</Heading>
        <ul>
          {ALLOWED.conditional.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
      <div className="bb-allowed__col bb-allowed__col--no" id="not-allowed">
        <Heading>Not Allowed</Heading>
        <ul>
          {notAllowed.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function BulletList({items}: {items: readonly string[]}) {
  return (
    <ul className="bb-bullets">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

/** "Additional Fees" box ($35 electronics, $80 mattress / box spring). */
export function FeeList({headingLevel = 'h3'}: {headingLevel?: 'h2' | 'h3'}) {
  const Heading = headingLevel;
  const titleId = useId();
  return (
    <section className="bb-fees" aria-labelledby={titleId}>
      <Heading id={titleId}>Additional Fees</Heading>
      <ul>
        {ADDITIONAL_FEES.map((fee) => (
          <li key={fee.kind}>
            <span>{fee.label}</span>
            <strong>
              {fee.price !== null ? formatUsd(fee.price) : '—'}{' '}
              <small>{fee.unit}</small>
            </strong>
          </li>
        ))}
      </ul>
      <p className="bb-fees__when">Charged when you schedule your pickup.</p>
    </section>
  );
}
