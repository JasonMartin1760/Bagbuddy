import {useEffect, type MouseEvent} from 'react';
import {Link, useLoaderData} from 'react-router';
import type {Route} from './+types/dumpster-bag-pickup';
import {AllowedLists, BulletList} from '~/components/bagbuddy/InfoBlocks';
import {LiteAccordion, LiteIcon} from '~/components/bagbuddy/Compact';
import {ContactSheet} from '~/components/ContactSheet';
import {SITE, phoneHref} from '~/config/site';
import {
  PRODUCT_PRICING,
  formatUsd,
  type ProductPricing,
} from '~/config/pricing';
import landingStyles from '~/styles/landing.css?url';
import {ALLOWED, HOW_FULL, PICKUP_FEES_INTRO, PLACEMENT} from '~/data/content';
import {FeesStepPurchase} from '~/components/bagbuddy/FeesStep';
import {loadFeeVariants, type FeeVariant} from '~/lib/feeVariants';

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

export async function loader({context}: Route.LoaderArgs) {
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
    variantId: variant?.id ?? null,
    variantAvailable: variant?.availableForSale ?? false,
    feeVariants,
  };
}

export const links: Route.LinksFunction = () => [
  {rel: 'stylesheet', href: landingStyles},
];

export const meta: Route.MetaFunction = () => {
  return [
    {title: 'Dumpster Bag Pickup in Colorado Springs | Bag Buddy Dumpsters'},
    {
      name: 'description',
      content:
        'Need dumpster bag pickup in Colorado Springs? Pickup from $130 for any brand or size. Book online in minutes; we pick up most bags within three business days.',
    },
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
        <div className="bb-container bb-landing__hero-inner">
          <h1 className="bb-hero__title bb-hero__title-main">
            <span>Bagster® Pickup</span> <span>&amp;</span>{' '}
            <span className="bb-landing__title-last">
              Dumpster Bag Pickup Service
            </span>
          </h1>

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
              <LiteIcon name="pin" />
              <span>Colorado Springs and surrounding metro area</span>
            </li>
            <li>
              <LiteIcon name="clock" />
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
              <LiteIcon name="tie" />
              <h3>Make sure the handles reach together</h3>
              <p>So our crane can hook on.</p>
            </li>
            <li>
              <LiteIcon name="pin" />
              <h3>Place where we can reach it</h3>
              <p>Leave a clear, safe path for the truck.</p>
            </li>
            <li>
              <LiteIcon name="truck" />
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
          <p className="bb-lite__details-intro">
            Already have a filled dumpster bag? Book your pickup online in
            minutes.
          </p>
          <div className="bb-lite__accordions">
            <LiteAccordion id="allowed" title={ALLOWED.title} icon="bag">
              <p>{ALLOWED.intro}</p>
              <AllowedLists
                headingLevel="h3"
                notAllowed={ALLOWED.notAllowed.map((item) =>
                  item === 'Infectious or medical waste'
                    ? 'Medical waste'
                    : item,
                )}
              />
            </LiteAccordion>

            <LiteAccordion
              id={PLACEMENT_ID}
              title="Where Can I Place My Dumpster Bag?"
              icon="pin"
            >
              <BulletList
                items={PLACEMENT.points.filter(
                  (point) =>
                    point !==
                    "There must be a clear, safe path for the truck and the surface must be strong enough to support the truck's weight.",
                )}
              />
            </LiteAccordion>

            <LiteAccordion
              id="how-full"
              title="How Full Can I Fill My Dumpster Bag?"
              icon="weight"
            >
              <BulletList
                items={[
                  'You can fill the bag completely full as long as the handles reach together or can be tied together. This is required so our crane can hook onto the bag safely.',
                  ...HOW_FULL.points.slice(1),
                ]}
              />
            </LiteAccordion>
            <LiteAccordion
              id="buy-bag"
              title="Where Can I Buy a Dumpster Bag?"
              icon="shop"
            >
              <p>
                See our{' '}
                <Link to="/products/dumpster-bag">Bag Buddy Dumpster Bag</Link>{' '}
                for ordering and details.
              </p>
              <p>
                You can also buy a Bagster® bag at Home Depot, Lowe&rsquo;s,
                Amazon, and many local hardware stores.
              </p>
            </LiteAccordion>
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
              subtleBack
            />
          </div>
          <p>For a specific day, call, text, or email us.</p>
        </div>
      </section>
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

function scrollToCheckout(event: MouseEvent<HTMLAnchorElement>) {
  const section = document.getElementById(CHECKOUT_ID);
  if (!section) return;
  event.preventDefault();
  section.scrollIntoView({behavior: 'smooth', block: 'start'});
  section
    .querySelector<HTMLButtonElement>('.bb-buy button')
    ?.focus({preventScroll: true});
}
