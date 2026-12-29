import type {ReactNode} from 'react';

/**
 * Compact icon rows and white tap-to-open cards, shared by the ad landing
 * page (/dumpster-bag-pickup) and the homepage. Styles live in
 * app/styles/landing.css (classes start with bb-lite__).
 */

export type LiteIconName =
  | 'pin'
  | 'clock'
  | 'tie'
  | 'truck'
  | 'shop'
  | 'bag'
  | 'weight'
  | 'calendar'
  | 'dollar';

const ICON_PATHS: Record<LiteIconName, ReactNode> = {
  pin: (
    <>
      <path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" />
      <circle cx="12" cy="10" r="2.5" />
    </>
  ),
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  tie: (
    <>
      <path d="M5 8h14l-2 13H7L5 8Z" />
      <path d="M8 8V6a4 4 0 0 1 8 0v2M9 12h6" />
    </>
  ),
  truck: (
    <>
      <path d="M2 16h12V8H2v8ZM14 11h4l4 4v1h-2" />
      <circle cx="6.5" cy="17.5" r="2" />
      <circle cx="16.5" cy="17.5" r="2" />
      <path d="M9 17.5h5M6 8V3l10 3v3" />
    </>
  ),
  shop: (
    <>
      <path d="M3 10l2-6h14l2 6" />
      <path d="M4 10v10h16V10M3 10h18" />
      <path d="M10 20v-6h4v6" />
    </>
  ),
  bag: (
    <>
      <path d="M5 7h14v14H5V7ZM9 7V5a3 3 0 0 1 6 0v2M9 14l2 2 4-4" />
    </>
  ),
  weight: (
    <>
      <path d="M7 8h10l4 13H3L7 8Z" />
      <circle cx="12" cy="5" r="2" />
    </>
  ),
  calendar: (
    <>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </>
  ),
  dollar: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 6.5v11M15 9.2c-.6-.9-1.7-1.4-3-1.4-1.7 0-3 .9-3 2.1 0 2.9 6 1.4 6 4.3 0 1.2-1.3 2.1-3 2.1-1.3 0-2.4-.5-3-1.4" />
    </>
  ),
};

export function LiteIcon({name}: {name: LiteIconName}) {
  return (
    <svg
      className="bb-lite__icon"
      viewBox="0 0 24 24"
      width="24"
      height="24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {ICON_PATHS[name]}
    </svg>
  );
}

/** Yellow numbered circle, the same size as the step icon circles. */
export function LiteNumber({number}: {number: number}) {
  return (
    <span className="bb-lite__icon bb-lite__number" aria-hidden="true">
      {number}
    </span>
  );
}

/** White rounded card with an icon, a title and a purple + that expands. */
export function LiteAccordion({
  id,
  title,
  icon,
  headingLevel = 'h3',
  children,
}: {
  id: string;
  title: string;
  icon: LiteIconName;
  headingLevel?: 'h2' | 'h3';
  children: ReactNode;
}) {
  const Heading = headingLevel;
  return (
    <details className="bb-lite__accordion" id={id}>
      <summary>
        <LiteIcon name={icon} />
        <Heading>{title}</Heading>
        <span className="bb-lite__toggle" aria-hidden="true" />
      </summary>
      <div className="bb-lite__accordion-body">{children}</div>
    </details>
  );
}
