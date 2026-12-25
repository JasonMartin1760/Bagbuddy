/**
 * Public Google Ads tracking configuration (no secrets).
 *
 * Conversion actions in Google Ads account 409-816-1295 (both SECONDARY so
 * they do not disturb the existing Smart campaign):
 * - Pickup purchase (Hydrogen): ID 7960527987 -> AW-11088484137/5sqvCPOI8NMdEKmus6cp
 *   (fired on Shopify Checkout via Customer Events / Google & YouTube app)
 * - Phone click (Hydrogen):     ID 7960527990 -> AW-11088484137/M0CQCPaI8NMdEKmus6cp
 *   (fired on storefront tel: link clicks)
 *
 * Oxygen environment variables PUBLIC_GOOGLE_ADS_ID and
 * PUBLIC_GOOGLE_ADS_PHONE_CONVERSION_LABEL override the defaults when set.
 */

export const DEFAULT_GOOGLE_ADS_ID = 'AW-11088484137';
export const DEFAULT_PHONE_CONVERSION_LABEL = 'M0CQCPaI8NMdEKmus6cp';
export const DEFAULT_PURCHASE_CONVERSION_LABEL = '5sqvCPOI8NMdEKmus6cp';

export const CROSS_DOMAIN_LINKER_DOMAINS = [
  'bagbuddydumpsters.com',
  'ubfvrt-e0.myshopify.com',
  'checkout.bagbuddydumpsters.com',
] as const;

export interface GoogleAdsConfig {
  adsId: string;
  phoneConversionSendTo: string | null;
}

export function getGoogleAdsConfig(
  env?: Partial<
    Pick<
      Env,
      'PUBLIC_GOOGLE_ADS_ID' | 'PUBLIC_GOOGLE_ADS_PHONE_CONVERSION_LABEL'
    >
  >,
): GoogleAdsConfig {
  const adsId = env?.PUBLIC_GOOGLE_ADS_ID?.trim() || DEFAULT_GOOGLE_ADS_ID;
  const phoneLabel =
    env?.PUBLIC_GOOGLE_ADS_PHONE_CONVERSION_LABEL?.trim() ||
    DEFAULT_PHONE_CONVERSION_LABEL;

  return {
    adsId,
    phoneConversionSendTo: adsId && phoneLabel ? `${adsId}/${phoneLabel}` : null,
  };
}
