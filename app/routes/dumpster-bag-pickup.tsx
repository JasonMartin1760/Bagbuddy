import {useEffect, type MouseEvent, type ReactNode} from 'react';
import {useLoaderData} from 'react-router';
import type {Route} from './+types/dumpster-bag-pickup';
import {
  AllowedLists,
  BulletList,
  FeeList,
} from '~/components/bagbuddy/InfoBlocks';
import {ContactSheet} from '~/components/ContactSheet';
import {SITE, pageTitle, phoneHref} from '~/config/site';
import {
  PRODUCT_PRICING,
  formatUsd,
  type ProductPricing,
} from '~/config/pricing';
import landingStyles from '~/styles/landing.css?url';
import {ALLOWED, HOW_FULL, PICKUP_FEES_INTRO, PLACEMENT} from '~/data/content';
import {FeesStepPurchase} from '~/components/bagbuddy/FeesStep';
import {loadFeeVariants, type FeeVariant} from '~/lib/feeVariants';

const PAGE_PATH = '/dumpster-bag-pickup';
const CHECKOUT_ID = 'checkout';
const PLACEMENT_ID = 'placement';
const PICKUP = PRODUCT_PRICING['pickup-colorado-springs'];

const PICKUP_VARIANT_QUERY = `#graphql
  query DumpsterBagPickupProduct($handle: String!) {
    product(handle: $handle) {
      id
      handle
      title
      selectedOrFirstAvailableVariant {
        id
        availableForSale
      }
    }
  }
` as const;

export async function loader({context, request}: Route.LoaderArgs) {
  const canonicalUrl = new URL(PAGE_PATH, request.url).href;
  const {storefront} = context;
  // Ad landing page: serve the variant lookups from Oxygen's cache so the
  // page doesn't wait on the Storefront API. Variant IDs don't change;
  // availability refreshes in the background every few minutes.
  const cache = storefront.CacheCustom({
    mode: 'public',
    maxAge: 300,
    staleWhileRevalidate: 86400,
  });
  const [{product}, feeVariants] = await Promise.all([
    storefront.query(PICKUP_VARIANT_QUERY, {
      variables: {handle: PICKUP.handle},
      cache,
    }),
    loadFeeVariants(storefront, cache),
  ]);
  const variant = product?.selectedOrFirstAvailableVariant;

  return {
    canonicalUrl,
    variantId: variant?.id ?? null,
    variantAvailable: variant?.availableForSale ?? false,
    feeVariants,
  };
}

export const links: Route.LinksFunction = () => [
  {rel: 'stylesheet', href: landingStyles},
];

export const meta: Route.MetaFunction = ({data}) => {
  return [
    {title: pageTitle('Dumpster Bag Pickup Service')},
    {
      name: 'description',
      content:
        'Dumpster bag pickup service. Any brand, any size. Colorado Springs and surrounding metro area. Already have a filled dumpster bag, like the Bagster®? Book your pickup online in minutes. We pick up most bags within three business days.',
    },
    {rel: 'canonical', href: data?.canonicalUrl ?? PAGE_PATH},
  ];
};

/**
 * Google Ads landing page for customers who already have a filled dumpster
 * bag and need pickup in the Colorado Springs area. Ads are geo-fenced, so
 * checkout is shown immediately (no zip checker). Not linked from the main
 * nav.
 */
export default function DumpsterBagPickupLanding() {
  const {variantId, variantAvailable, feeVariants} =
    useLoaderData<typeof loader>();

  // Open the matching accordion when a visitor arrives at a section link.
  useEffect(() => {
    function openHash() {
      const id = window.location.hash.slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      const details = target?.closest('details');
      if (details && target?.closest('.bb-landing')) {
        details.open = true;
        target.scrollIntoView({block: 'start'});
      }
    }
    openHash();
    window.addEventListener('hashchange', openHash);
    return () => window.removeEventListener('hashchange', openHash);
  }, []);

  return (
    <div className="bb-page bb-landing bb-landing--lite">
      <section
        className="bb-hero bb-landing-hero"
        aria-label="Dumpster bag pickup"
      >
        <div className="bb-container">
          <h1>Dumpster Bag &amp; Bagster® Pickup Service</h1>
          <p className="bb-landing__tagline">
            Dumpster bags. When you need it, where you need it.
          </p>
          <p className="bb-landing__compact-price">
            {PICKUP.price !== null ? (
              <>
                <strong>{formatUsd(PICKUP.price)} pickup</strong>, Colorado
                Springs
              </>
            ) : null}
            <span className="bb-landing__compact-brand">
              Any brand, any size
            </span>
          </p>

          {/* The real booking start button (extras + hazmat step, then
              checkout), lifted to the top so it shows without scrolling. */}
          <div className="bb-landing__book-top" id={CHECKOUT_ID}>
            <BookPickupStart
              pricing={PICKUP}
              variantId={variantId}
              variantAvailable={variantAvailable}
              feeVariants={feeVariants}
            />
            {SITE.phone ? (
              <a
                className="bb-btn bb-btn--outline-light bb-btn--lg bb-landing__call"
                href={phoneHref(SITE.phone)}
              >
                Call or text {SITE.phone}
              </a>
            ) : null}
          </div>

          <ul className="bb-lite__facts">
            <li>
              <Icon name="pin" />
              <span>Colorado Springs and surrounding metro area</span>
            </li>
            <li>
              <Icon name="clock" />
              <span>{SITE.pickupPromise}</span>
            </li>
          </ul>
        </div>
      </section>

      <section
        className="bb-section bb-lite__section"
        aria-labelledby="how-pickup-title"
      >
        <div className="bb-container bb-narrow">
          <h2 id="how-pickup-title" className="bb-section__title">
            How pickup works
          </h2>
          <ol className="bb-lite__steps">
            <li>
              <Icon name="tie" />
              <h3>Connect the handles</h3>
              <p>So our crane can hook on.</p>
            </li>
            <li>
              <Icon name="pin" />
              <h3>Place where we can reach it</h3>
              <p>Leave a clear, safe path for the truck.</p>
            </li>
            <li>
              <Icon name="truck" />
              <h3>We pick it up</h3>
              <p>From your driveway or alley.</p>
            </li>
          </ol>
        </div>
      </section>

      <section
        className="bb-section bb-section--tint bb-lite__section"
        aria-labelledby="details-title"
      >
        <div className="bb-container bb-narrow">
          <h2 id="details-title" className="bb-section__title">
            Pickup details
          </h2>
          <div className="bb-lite__accordions">
            <Accordion id="fees" title="Price and extra fees" icon="tag">
              <p>
                Already have a filled dumpster bag, like the Bagster®? Book your
                pickup online in minutes.
              </p>
              {PICKUP.price !== null ? (
                <p className="bb-lite__price">
                  <strong>{formatUsd(PICKUP.price)}</strong> {PICKUP.unit}
                </p>
              ) : null}
              <BulletList
                items={[
                  'Crane-truck pickup of one filled dumpster bag',
                  'Colorado Springs area',
                  'Driveways and alleys',
                ]}
              />
              <FeeList headingLevel="h3" />
            </Accordion>

            <Accordion id="allowed" title={ALLOWED.title} icon="bag">
              <p>{ALLOWED.intro}</p>
              <AllowedLists headingLevel="h3" />
            </Accordion>

            <Accordion id={PLACEMENT_ID} title={PLACEMENT.title} icon="pin">
              <p>
                We pick up dumpster bags like the Bagster when they are placed
                and filled according to the rules below.
              </p>
              <BulletList items={PLACEMENT.points} />
            </Accordion>

            <Accordion id="how-full" title={HOW_FULL.title} icon="weight">
              <BulletList items={HOW_FULL.points} />
            </Accordion>
          </div>
        </div>
      </section>

      <section className="bb-lite__final" aria-label="Book your pickup">
        <div className="bb-container bb-narrow">
          <div className="bb-lite__final-actions">
            <a
              className="bb-btn bb-btn--yellow bb-btn--lg"
              href={`#${CHECKOUT_ID}`}
              onClick={scrollToCheckout}
            >
              Book pickup
              {PICKUP.price !== null ? ' — ' + formatUsd(PICKUP.price) : null}
            </a>
            <ContactSheet
              label="Need a specific day?"
              buttonClassName="bb-btn bb-btn--outline-light bb-btn--lg"
              title="How would you like to reach us?"
            />
          </div>
          <p>For a specific day, call, text, or email us.</p>
        </div>
      </section>

      <p className="bb-landing__disclaimer">
        Bagster® is a registered trademark of Waste Management, Inc. Bag Buddy
        Dumpsters is an independent company and is not affiliated with, endorsed
        by, or sponsored by Waste Management.
      </p>
    </div>
  );
}

function BookPickupStart({
  pricing,
  variantId,
  variantAvailable,
  feeVariants,
}: {
  pricing: ProductPricing;
  variantId: string | null;
  variantAvailable: boolean;
  feeVariants: FeeVariant[];
}) {
  const priceLabel =
    pricing.price !== null ? ` — ${formatUsd(pricing.price)}` : '';

  if (!variantId) {
    return (
      <p
        className="bb-landing__fallback bb-landing__fallback--hero"
        role="status"
      >
        Online checkout isn&rsquo;t available right now.
      </p>
    );
  }

  return (
    <FeesStepPurchase
      mainVariant={{id: variantId, availableForSale: variantAvailable}}
      feeVariants={feeVariants}
      mainAttributeKey="Add-on items reviewed"
      showDriverNotes
      goTo="checkout"
      startClassName="bb-btn bb-btn--yellow bb-btn--lg"
      startLabel={`Book pickup${priceLabel}`}
      submitLabel="Continue to checkout"
      intro={PICKUP_FEES_INTRO}
    />
  );
}

type IconName = 'pin' | 'clock' | 'tie' | 'truck' | 'tag' | 'bag' | 'weight';

const ICON_PATHS: Record<IconName, ReactNode> = {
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
  tag: (
    <>
      <path d="M3 12V3h9l9 9-9 9-9-9Z" />
      <circle cx="7.5" cy="7.5" r="1" />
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
};

function Icon({name}: {name: IconName}) {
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

function Accordion({
  id,
  title,
  icon,
  children,
}: {
  id: string;
  title: string;
  icon: IconName;
  children: ReactNode;
}) {
  return (
    <details className="bb-lite__accordion" id={id}>
      <summary>
        <Icon name={icon} />
        <h3>{title}</h3>
        <span className="bb-lite__toggle" aria-hidden="true" />
      </summary>
      <div className="bb-lite__accordion-body">{children}</div>
    </details>
  );
}

function scrollToCheckout(event: MouseEvent<HTMLAnchorElement>) {
  const section = document.getElementById(CHECKOUT_ID);
  if (!section) return;
  event.preventDefault();
  section.scrollIntoView({behavior: 'smooth', block: 'start'});
  section
    .querySelector<HTMLButtonElement>('.bb-buy button')
    ?.focus({preventScroll: true});
}
