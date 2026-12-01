import localFont from "next/font/local";

/**
 * Manrope Bold, the typeface of the LibreOutbox wordmark (latin subset, SIL OFL 1.1, see
 * `public/licenses/manrope-OFL.txt`). Bundled and served from this origin, so the CSP's
 * `font-src 'self'` holds. Only the 700 weight is shipped: it sets the wordmark, never body text.
 */
export const manrope = localFont({
  src: "../fonts/manrope/manrope-latin-700.woff2",
  weight: "700",
  display: "swap",
});
