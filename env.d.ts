/// <reference types="vite/client" />
/// <reference types="react-router" />
/// <reference types="@shopify/oxygen-workers-types" />
/// <reference types="@shopify/hydrogen/react-router-types" />

// Enhance TypeScript's built-in typings.
import '@total-typescript/ts-reset';

declare global {
  interface Env {
    /** Optional override for the public Google Ads tag ID (e.g. AW-11088484137). */
    PUBLIC_GOOGLE_ADS_ID?: string;
    /** Optional override for the Google Ads phone-click conversion label. */
    PUBLIC_GOOGLE_ADS_PHONE_CONVERSION_LABEL?: string;
  }
}
