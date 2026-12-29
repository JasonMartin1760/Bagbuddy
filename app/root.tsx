import {Analytics, getShopAnalytics, useNonce} from '@shopify/hydrogen';
import {
  Outlet,
  useRouteError,
  isRouteErrorResponse,
  type ShouldRevalidateFunction,
  Links,
  Meta,
  Scripts,
  ScrollRestoration,
  useRouteLoaderData,
  useLocation,
} from 'react-router';
import type {Route} from './+types/root';
import favicon from '~/assets/favicon.svg';
import favicon16 from '~/assets/favicon-16.png';
import favicon32 from '~/assets/favicon-32.png';
import appleTouchIcon from '~/assets/apple-touch-icon.png';
import {pageTitle} from '~/config/site';
import {HEADER_QUERY} from '~/lib/fragments';
import {BUSINESS_JSON_LD, canonicalUrl, getCheckoutDomain} from '~/lib/seo';
import resetStyles from '~/styles/reset.css?url';
import appStyles from '~/styles/app.css?url';
import bagBuddyStyles from '~/styles/bagbuddy.css?url';
import {GoogleAdsTag} from './components/GoogleAdsTag';
import {PageLayout} from './components/PageLayout';
import {getGoogleAdsConfig} from './config/tracking';
import {useEffect} from 'react';

export type RootLoader = typeof loader;

/**
 * This is important to avoid re-fetching root queries on sub-navigations
 */
export const shouldRevalidate: ShouldRevalidateFunction = ({
  formMethod,
  currentUrl,
  nextUrl,
}) => {
  // revalidate when a mutation is performed e.g add to cart, login...
  if (formMethod && formMethod !== 'GET') return true;

  // revalidate when manually revalidating via useRevalidator
  if (currentUrl.toString() === nextUrl.toString()) return true;

  // Defaulting to no revalidation for root loader data to improve performance.
  // When using this feature, you risk your UI getting out of sync with your server.
  // Use with caution. If you are uncomfortable with this optimization, update the
  // line below to `return defaultShouldRevalidate` instead.
  // For more details see: https://remix.run/docs/en/main/route/should-revalidate
  return false;
};

/**
 * The main and reset stylesheets are added in the Layout component
 * to prevent a bug in development HMR updates.
 *
 * This avoids the "failed to execute 'insertBefore' on 'Node'" error
 * that occurs after editing and navigating to another page.
 *
 * It's a temporary fix until the issue is resolved.
 * https://github.com/remix-run/remix/issues/9242
 */
export function links() {
  return [
    {
      rel: 'preconnect',
      href: 'https://cdn.shopify.com',
    },
    {
      rel: 'preconnect',
      href: 'https://shop.app',
    },
    {rel: 'icon', type: 'image/svg+xml', href: favicon},
    {rel: 'icon', type: 'image/png', sizes: '32x32', href: favicon32},
    {rel: 'icon', type: 'image/png', sizes: '16x16', href: favicon16},
    {rel: 'apple-touch-icon', sizes: '180x180', href: appleTouchIcon},
  ];
}

/**
 * Fallback tab title when a route does not export its own. Child route
 * titles replace this; we skip it when a match already set one so the
 * document does not end up with two <title> tags.
 */
export const meta: Route.MetaFunction = ({matches}) => {
  const hasChildTitle = matches.some(
    (match, index) =>
      index > 0 &&
      match?.meta?.some((tag) => 'title' in tag && Boolean(tag.title)),
  );
  return hasChildTitle ? [] : [{title: pageTitle()}];
};

const SITE_URL = 'https://bagbuddydumpsters.com';
const DEFAULT_DESCRIPTION =
  'Dumpster bag pickup in Colorado Springs. Already have a filled dumpster bag? Book a crane-truck pickup online, or buy a dumpster bag.';

export async function loader(args: Route.LoaderArgs) {
  // Start fetching non-critical data without blocking time to first byte
  const deferredData = loadDeferredData(args);

  // Await the critical data required to render initial state of the page
  const criticalData = await loadCriticalData(args);

  const {storefront, env} = args.context;

  return {
    ...deferredData,
    ...criticalData,
    publicStoreDomain: env.PUBLIC_STORE_DOMAIN,
    // Shopify's checkout host, used for cart permalinks (falls back to the
    // myshopify store domain, which serves the same checkout).
    checkoutDomain: getCheckoutDomain(env),
    googleAds: getGoogleAdsConfig(env),
    shop: getShopAnalytics({
      storefront,
      publicStorefrontId: env.PUBLIC_STOREFRONT_ID,
    }),
    consent: {
      checkoutDomain: getCheckoutDomain(env),
      storefrontAccessToken: env.PUBLIC_STOREFRONT_API_TOKEN,
      withPrivacyBanner: false,
      // localize the privacy banner
      country: args.context.storefront.i18n.country,
      language: args.context.storefront.i18n.language,
    },
  };
}

/**
 * Load data necessary for rendering content above the fold. This is the critical data
 * needed to render the page. If it's unavailable, the whole page should 400 or 500 error.
 */
async function loadCriticalData({context}: Route.LoaderArgs) {
  const {storefront} = context;

  const [header] = await Promise.all([
    storefront.query(HEADER_QUERY, {
      cache: storefront.CacheLong(),
      variables: {
        headerMenuHandle: 'main-menu', // Adjust to your header menu handle
      },
    }),
    // Add other queries here, so that they are loaded in parallel
  ]);

  return {header};
}

/**
 * Load data for rendering content below the fold. This data is deferred and will be
 * fetched after the initial page load. If it's unavailable, the page should still 200.
 * Make sure to not throw any errors here, as it will cause the page to 500.
 */
function loadDeferredData({context}: Route.LoaderArgs) {
  const {customerAccount, cart} = context;

  // The site footer is built from app/config/site.ts, so the Shopify footer
  // menu isn't fetched (one less Storefront API call per page).
  return {
    cart: cart.get().then(async (current) => {
      if (!current) return current;
      const {sanitizePickupCart} = await import('~/lib/pickupZipGate.server');
      return sanitizePickupCart(current);
    }),
    isLoggedIn: customerAccount.isLoggedIn(),
  };
}

export function Layout({children}: {children?: React.ReactNode}) {
  const nonce = useNonce();
  const location = useLocation();

  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width,initial-scale=1" />
        <link rel="stylesheet" href={resetStyles}></link>
        <link rel="stylesheet" href={appStyles}></link>
        <link rel="stylesheet" href={bagBuddyStyles}></link>
        <link
          rel="preload"
          href="/fonts/PaytoneOne-Regular.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <link
          rel="preload"
          href="/fonts/Montserrat-Variable.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <meta name="theme-color" content="#472F92" />
        {/* Social share tags (Open Graph / Twitter) for every page. */}
        <meta property="og:site_name" content="Bag Buddy Dumpsters" />
        <meta property="og:type" content="website" />
        <meta property="og:title" content={pageTitle()} />
        <meta property="og:description" content={DEFAULT_DESCRIPTION} />
        <meta
          property="og:image"
          content={`${SITE_URL}/images/bagbuddy-logo-color.png`}
        />
        <meta property="og:image:alt" content="Bag Buddy Dumpsters logo" />
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:title" content={pageTitle()} />
        <meta name="twitter:description" content={DEFAULT_DESCRIPTION} />
        <meta
          name="twitter:image"
          content={`${SITE_URL}/images/bagbuddy-logo-color.png`}
        />
        <link rel="canonical" href={canonicalUrl(location.pathname)} />
        <script
          type="application/ld+json"
          nonce={nonce}
          suppressHydrationWarning
          dangerouslySetInnerHTML={{__html: BUSINESS_JSON_LD}}
        />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration nonce={nonce} />
        <Scripts nonce={nonce} />
      </body>
    </html>
  );
}

/**
 * Coming back with the browser's Back button from Shopify checkout (or any
 * other site) can restore this page from the back/forward cache exactly as
 * it was left: a "Going to checkout…" button stuck disabled, the pickup
 * step still open, a stale cart. Reload in that case so the page is live.
 */
function useReloadOnBackForwardRestore() {
  useEffect(() => {
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) window.location.reload();
    }
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);
}

export default function App() {
  const data = useRouteLoaderData<RootLoader>('root');
  useReloadOnBackForwardRestore();

  if (!data) {
    return <Outlet />;
  }

  return (
    <Analytics.Provider
      cart={data.cart}
      shop={data.shop}
      consent={data.consent}
    >
      <GoogleAdsTag
        adsId={data.googleAds.adsId}
        phoneConversionSendTo={data.googleAds.phoneConversionSendTo}
      />
      <PageLayout {...data}>
        <Outlet />
      </PageLayout>
    </Analytics.Provider>
  );
}

export function ErrorBoundary() {
  const error = useRouteError();
  let errorMessage = 'Unknown error';
  let errorStatus = 500;

  if (isRouteErrorResponse(error)) {
    errorMessage = error?.data?.message ?? error.data;
    errorStatus = error.status;
  } else if (error instanceof Error) {
    errorMessage = error.message;
  }

  const tabTitle =
    errorStatus === 404
      ? pageTitle('Page not found')
      : pageTitle('Something went wrong');
  useEffect(() => {
    document.title = tabTitle;
  }, [tabTitle]);

  return (
    <div className="route-error">
      <h1>Oops</h1>
      <h2>{errorStatus}</h2>
      {errorMessage && (
        <fieldset>
          <pre>{errorMessage}</pre>
        </fieldset>
      )}
    </div>
  );
}
