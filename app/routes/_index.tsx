import {useEffect, useState} from 'react';
import {Link} from 'react-router';
import type {Route} from './+types/_index';
import {ServiceMap} from '~/components/bagbuddy/ServiceMap';
import {ContactSheet} from '~/components/ContactSheet';
import {ZipChecker, isServedZip} from '~/components/bagbuddy/ZipChecker';
import type {ServiceZip} from '~/data/serviceAreas';
import {
  AllowedLists,
  BulletList,
  FeeList,
} from '~/components/bagbuddy/InfoBlocks';
import {
  LiteAccordion,
  LiteIcon,
  type LiteIconName,
} from '~/components/bagbuddy/Compact';
import landingStyles from '~/styles/landing.css?url';
import {
  BOOK_PICKUP_PATH,
  BUY_BAG_PATH,
  SITE,
  bagPickupStartingAt,
  pageTitle,
  phoneHref,
} from '~/config/site';
import {TESTIMONIALS} from '~/config/testimonials';
import {LANDING_PATH} from '~/lib/seo';
import {
  LOWEST_PICKUP_PRICE,
  PRODUCT_PRICING,
  formatUsd,
} from '~/config/pricing';
import {
  ABOUT,
  ALLOWED,
  HOW_FULL,
  HOW_IT_WORKS,
  PLACEMENT,
  WHY_DUMPSTER_BAG,
} from '~/data/content';

export const links: Route.LinksFunction = () => [
  {rel: 'stylesheet', href: landingStyles},
];

export const meta: Route.MetaFunction = () => {
  return [
    {title: pageTitle('Dumpster Bag Pickup in Colorado Springs')},
    {
      name: 'description',
      content:
        'Dumpster bag pickup in Colorado Springs and Woodland Park from $130. Buy a 3-cubic-yard bag for $30, or book a crane-truck pickup of your full bag online.',
    },
  ];
};

export default function Homepage() {
  // Main zip check lives in the pickup flow (/book-pickup, step 1); the
  // compact checker under the map highlights the matched area here.
  const bookHref = BOOK_PICKUP_PATH;
  const [match, setMatch] = useState<ServiceZip | null>(null);
  const matchedArea = isServedZip(match) ? match.area : null;
  const bag = PRODUCT_PRICING['dumpster-bag'];

  const hero = SITE.heroImage;

  // Section links (menu, footer, product pages) point at /#allowed,
  // /#placement, /#not-allowed and /#why-dumpster-bag. Those sections are
  // now tap-to-open cards, so open the card before scrolling to it.
  useEffect(() => {
    function openHash() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      if (!id) return;
      const target = document.getElementById(id);
      if (!target?.closest('.bb-home')) return;
      const details =
        target instanceof HTMLDetailsElement
          ? target
          : target.closest('details');
      if (!details) return;
      details.open = true;
      target.scrollIntoView({block: 'start'});
    }
    openHash();
    window.addEventListener('hashchange', openHash);
    // Same-page links (for example in the menu) don't always fire hashchange.
    function onClick(event: MouseEvent) {
      const link = (event.target as Element | null)?.closest?.('a[href]');
      const href = link?.getAttribute('href') ?? '';
      if (!href.includes('#')) return;
      const url = new URL(href, window.location.href);
      if (url.pathname !== window.location.pathname || !url.hash) return;
      window.setTimeout(openHash, 0);
    }
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener('hashchange', openHash);
      document.removeEventListener('click', onClick);
    };
  }, []);

  return (
    <div className="bb-home">
      {/* Hero: heading, starting price and the two main buttons, then the map. */}
      {/* TODO(Jason): swap the placeholder for the truck photo in app/config/site.ts. */}
      <section
        className={hero.src ? 'bb-hero bb-hero--photo' : 'bb-hero'}
        aria-labelledby="hero-title"
      >
        {hero.src ? (
          <picture className="bb-hero__bg">
            {hero.avifSrc ? (
              <source srcSet={hero.avifSrc} type="image/avif" />
            ) : null}
            <source
              srcSet={hero.src}
              type={hero.src.endsWith('.webp') ? 'image/webp' : undefined}
            />
            <img
              src={hero.fallbackSrc ?? hero.src}
              alt={hero.alt}
              width={1600}
              height={762}
              fetchPriority="high"
            />
          </picture>
        ) : null}
        <div className="bb-hero__inner">
          <div className="bb-hero__intro">
            <h1 id="hero-title" className="bb-hero__title">
              <span className="bb-hero__title-main">Dumpster bags.</span>{' '}
              <span className="bb-hero__title-sub">
                When you need it, where you need it.
              </span>
            </h1>
            {LOWEST_PICKUP_PRICE !== null ? (
              <p className="bb-hero__price">
                {bagPickupStartingAt(formatUsd(LOWEST_PICKUP_PRICE))}
              </p>
            ) : null}
          </div>
          <div className="bb-hero__ctas">
            <Link className="bb-btn bb-btn--yellow bb-btn--lg" to={bookHref}>
              Schedule Bag Pickup
            </Link>
            <Link
              className="bb-btn bb-btn--outline-light bb-btn--lg bb-hero__buy"
              to={BUY_BAG_PATH}
            >
              Buy a Bag
              {bag.price !== null ? ` — ${formatUsd(bag.price)}` : ''}
              {SITE.bagsComingSoon ? (
                <span className="bb-hero__soon">Coming soon</span>
              ) : null}
            </Link>
            {SITE.phone ? (
              <a
                className="bb-btn bb-btn--outline-light bb-btn--lg"
                href={phoneHref(SITE.phone)}
              >
                Call {SITE.phone}
              </a>
            ) : null}
          </div>
          {SITE.bagsComingSoon ? (
            <p className="bb-hero__bag-note">
              Bags coming soon — pickup available now for any filled dumpster
              bag. <Link to={BUY_BAG_PATH}>View bag details →</Link>
            </p>
          ) : null}
          <div className="bb-hero__map">
            <ServiceMap
              highlightedArea={matchedArea}
              footer={
                <ZipChecker
                  heading="Check if we serve your zip code"
                  headingLevel="h2"
                  variant="banner"
                  onAreaChange={setMatch}
                />
              }
            />
          </div>
        </div>
      </section>

      <section
        className="bb-section bb-home__section bb-home__how"
        aria-labelledby="how-title"
      >
        <div className="bb-container bb-narrow">
          <h2 id="how-title" className="bb-section__title">
            How It Works
          </h2>
          <ol className="bb-lite__steps bb-home__steps">
            {HOW_IT_WORKS.map((step, index) => (
              <li key={step.title}>
                <LiteIcon name={STEP_ICONS[index] ?? 'bag'} />
                <div className="bb-home__step-body">
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                  {index === 0 && bag.price !== null ? (
                    <p className="bb-step__price">
                      {formatUsd(bag.price)} <small>{bag.unit}</small>
                    </p>
                  ) : null}
                  {index === 0 ? (
                    <Link className="bb-step__link" to={BUY_BAG_PATH}>
                      {SITE.bagsComingSoon
                        ? 'Bags coming soon →'
                        : 'Buy a bag →'}
                    </Link>
                  ) : null}
                  {index === 2 ? (
                    <TruckPhoto className="bb-step__photo" />
                  ) : null}
                  {index === 2 ? (
                    <Link className="bb-step__link" to={bookHref}>
                      Schedule bag pickup →
                    </Link>
                  ) : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Same band as the ads landing page: Call / Text / Email sheet. */}
      <section className="bb-specific-day" aria-labelledby="specific-day-title">
        <div className="bb-container bb-specific-day__inner">
          <div>
            <h2 id="specific-day-title" className="bb-specific-day__title">
              Need a specific day?
            </h2>
            <p>Just ask. We&rsquo;ll do our best to work with your schedule.</p>
          </div>
          <ContactSheet
            label="Contact"
            buttonClassName="bb-btn bb-specific-day__btn bb-specific-day__btn--small"
            title="How would you like to reach us?"
          />
        </div>
      </section>

      <section
        className="bb-section bb-section--tint bb-home__section bb-home__details"
        aria-label="Dumpster bag details"
      >
        <div className="bb-container bb-narrow">
          <div className="bb-lite__accordions">
            <LiteAccordion
              id="allowed"
              title={ALLOWED.title}
              icon="bag"
              headingLevel="h2"
            >
              <p className="bb-section__intro">{ALLOWED.intro}</p>
              <AllowedLists />
            </LiteAccordion>

            <LiteAccordion
              id="placement"
              title={PLACEMENT.title}
              icon="pin"
              headingLevel="h2"
            >
              <BulletList items={PLACEMENT.points} />
            </LiteAccordion>

            <LiteAccordion
              id="how-full"
              title={HOW_FULL.title}
              icon="weight"
              headingLevel="h2"
            >
              <BulletList items={HOW_FULL.points} />
              <FeeList />
            </LiteAccordion>

            <LiteAccordion
              id="why-dumpster-bag"
              title={WHY_DUMPSTER_BAG.title}
              icon="calendar"
              headingLevel="h2"
            >
              <p className="bb-section__intro">{WHY_DUMPSTER_BAG.intro}</p>
              <BulletList items={WHY_DUMPSTER_BAG.points} />
              <p style={{marginTop: '1.25rem'}}>
                Already have a full bag? Learn more about{' '}
                <Link to={LANDING_PATH} style={{textDecoration: 'underline'}}>
                  dumpster bag pickup in Colorado Springs
                </Link>
                .
              </p>
            </LiteAccordion>
          </div>
        </div>
      </section>

      {/* Trust bar (PDF) renders once SITE.googleRating is set. */}
      <TrustBar />
      {/* Sample reviews stay hidden until real reviews replace them
          (set TESTIMONIALS.placeholder to false in app/config/testimonials.ts). */}
      {TESTIMONIALS.placeholder ? null : <Testimonials />}

      <section className="bb-section" id="about" aria-labelledby="about-title">
        <div className="bb-container bb-about">
          <h2 id="about-title" className="bb-section__title">
            {ABOUT.title}
          </h2>
          <div className="bb-about__story">
            {ABOUT.paragraphs.map((paragraph) => (
              <p key={paragraph} className="bb-lead bb-about__text">
                {paragraph}
              </p>
            ))}
          </div>
          <AboutSignature />
          <TruckPhoto className="bb-about__photo" />
          <div className="bb-cta-row bb-about__cta">
            <Link className="bb-btn bb-btn--purple bb-btn--lg" to={bookHref}>
              Schedule Bag Pickup
            </Link>
            <Link
              className="bb-btn bb-btn--outline bb-btn--lg"
              to={BUY_BAG_PATH}
            >
              {SITE.bagsComingSoon
                ? 'Dumpster Bags (Coming Soon)'
                : 'Buy a Dumpster Bag Now'}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/** Icon for each "How It Works" step, in order. */
const STEP_ICONS: readonly LiteIconName[] = ['shop', 'bag', 'truck'];

/** Google rating trust bar. Hidden until SITE.googleRating is set. */
function TrustBar() {
  if (SITE.googleRating === null) return null;
  const stars = '★★★★★';
  const content = (
    <>
      <span className="bb-trust__stars" aria-hidden="true">
        {stars}
      </span>
      <span>
        <strong>{SITE.googleRating.toFixed(1)}/5</strong> stars on Google
        {SITE.googleReviewCount !== null
          ? ` from ${SITE.googleReviewCount} reviews`
          : ''}
      </span>
    </>
  );
  return (
    <section className="bb-trust" aria-label="Google reviews">
      {SITE.googleReviewsUrl ? (
        <a
          href={SITE.googleReviewsUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          {content}
        </a>
      ) : (
        <p>{content}</p>
      )}
    </section>
  );
}

/** Customer quotes, shown in the trust bar's spot on the homepage. */
function Testimonials() {
  if (TESTIMONIALS.items.length === 0) return null;
  return (
    <section
      className="bb-section bb-testimonials"
      aria-labelledby="testimonials-title"
    >
      <div className="bb-container">
        <h2 id="testimonials-title" className="bb-testimonials__title">
          What customers say
        </h2>
        <ul className="bb-testimonials__grid">
          {TESTIMONIALS.items.map((item) => (
            <li key={item.name} className="bb-testimonial">
              <figure>
                <blockquote>
                  <p>&ldquo;{item.quote}&rdquo;</p>
                </blockquote>
                <figcaption>— {item.name}</figcaption>
              </figure>
            </li>
          ))}
        </ul>
        {TESTIMONIALS.placeholder ? (
          <p className="bb-muted bb-testimonials__note">
            Sample reviews. Real customer reviews coming soon.
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** Jason's truck photo; below the fold, so it lazy-loads. */
function TruckPhoto({className}: {className: string}) {
  const img = SITE.truckImage;
  return (
    <picture className={className}>
      {img.avifSrc ? <source srcSet={img.avifSrc} type="image/avif" /> : null}
      <source srcSet={img.src} type="image/webp" />
      <img
        src={img.fallbackSrc}
        alt={img.alt}
        width={img.width}
        height={img.height}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}

/**
 * Sign-off under Jason's story. Shows his photo beside it once
 * SITE.ownerPhoto is set; until then it's just the name line (no empty box).
 */
function AboutSignature() {
  const photo = SITE.ownerPhoto;
  return (
    <p className="bb-about__signature">
      {photo ? (
        <picture className="bb-about__avatar">
          <source srcSet={photo.src} type="image/webp" />
          <img
            src={photo.fallbackSrc}
            alt={photo.alt}
            width={64}
            height={64}
            loading="lazy"
            decoding="async"
          />
        </picture>
      ) : null}
      <span>
        <span aria-hidden="true">— </span>
        {ABOUT.signature}
      </span>
    </p>
  );
}
