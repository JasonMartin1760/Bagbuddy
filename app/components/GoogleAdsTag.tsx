import {useEffect} from 'react';
import {useAnalytics, useNonce} from '@shopify/hydrogen';
import {CROSS_DOMAIN_LINKER_DOMAINS} from '~/config/tracking';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

interface VisitorConsentCollectedDetail {
  analyticsAllowed?: boolean;
  marketingAllowed?: boolean;
  firstPartyMarketingAllowed?: boolean;
  thirdPartyMarketingAllowed?: boolean;
}

interface GoogleAdsTagProps {
  adsId: string;
  phoneConversionSendTo: string | null;
}

function ensureGtag(): (...args: unknown[]) => void {
  window.dataLayer = window.dataLayer || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
  }
  return window.gtag;
}

/**
 * Consent- and CSP-aware Google Ads tag (gtag.js) for Hydrogen.
 *
 * - Respects Shopify Customer Privacy via useAnalytics().canTrack() and the
 *   visitorConsentCollected document event (Google Consent Mode v2).
 * - Configures cross-domain linker so gclid carries from bagbuddydumpsters.com
 *   to Shopify's hosted Checkout.
 * - Tracks React Router page navigations, add-to-cart events, and delegated
 *   tel: link clicks (phone-click conversion).
 */
export function GoogleAdsTag({
  adsId,
  phoneConversionSendTo,
}: GoogleAdsTagProps) {
  const nonce = useNonce();
  const {subscribe, register, canTrack} = useAnalytics();

  useEffect(() => {
    if (!adsId) return;

    const {ready} = register('Google Ads');
    const gtag = ensureGtag();

    const initialGranted = canTrack();
    gtag('consent', 'default', {
      ad_storage: initialGranted ? 'granted' : 'denied',
      ad_user_data: initialGranted ? 'granted' : 'denied',
      ad_personalization: initialGranted ? 'granted' : 'denied',
      analytics_storage: initialGranted ? 'granted' : 'denied',
      wait_for_update: 500,
    });

    gtag('js', new Date());
    gtag('set', 'linker', {
      domains: [...CROSS_DOMAIN_LINKER_DOMAINS],
    });
    gtag('config', adsId, {
      send_page_view: false,
    });

    // Listen for Shopify Customer Privacy consent updates.
    const onConsentCollected = (event: Event) => {
      const detail = (event as CustomEvent<VisitorConsentCollectedDetail>)
        .detail;
      if (!detail) return;
      const marketing = detail.marketingAllowed ? 'granted' : 'denied';
      const analytics = detail.analyticsAllowed ? 'granted' : 'denied';
      gtag('consent', 'update', {
        ad_storage: marketing,
        ad_user_data: marketing,
        ad_personalization: marketing,
        analytics_storage: analytics,
      });
    };
    document.addEventListener('visitorConsentCollected', onConsentCollected);

    // Subscribe to Hydrogen analytics events.
    subscribe('page_viewed', (data) => {
      gtag('event', 'page_view', {
        page_location: data.url,
        send_to: adsId,
      });
    });

    subscribe('product_added_to_cart', (data) => {
      const total = data.cart?.cost?.totalAmount;
      gtag('event', 'add_to_cart', {
        currency: total?.currencyCode ?? 'USD',
        value: total?.amount ? Number(total.amount) : undefined,
        send_to: adsId,
      });
    });

    // Track any tap-to-call click across the storefront.
    const onDocumentClick = (event: MouseEvent) => {
      if (!phoneConversionSendTo) return;
      const target = event.target;
      if (!(target instanceof Element)) return;
      const anchor = target.closest('a[href^="tel:"]');
      if (!anchor) return;
      gtag('event', 'conversion', {
        send_to: phoneConversionSendTo,
        value: 0,
        currency: 'USD',
      });
    };
    document.addEventListener('click', onDocumentClick, {capture: true});

    ready();

    return () => {
      document.removeEventListener(
        'visitorConsentCollected',
        onConsentCollected,
      );
      document.removeEventListener('click', onDocumentClick, {capture: true});
    };
  }, [adsId, phoneConversionSendTo, register, subscribe, canTrack]);

  if (!adsId) return null;

  return (
    <script
      async
      nonce={nonce}
      src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(adsId)}`}
    />
  );
}
