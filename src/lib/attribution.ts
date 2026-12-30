/**
 * Where a visit came from — kept so an order can say which ad (or link, or
 * site) brought the buyer.
 *
 * Meta can tell Ads Manager which ad a sale came from, but only Meta sees that.
 * This is our own record of it: the ad's link carries utm_* tags (Ads Manager →
 * each ad → Tracking → URL parameters fills them in with the campaign, ad set
 * and ad names), TrackVisit keeps them in a first-party cookie from the page
 * the visitor lands on, and /api/orders hands them to place_order with the
 * order. The admin shows them on the order and totals sales by ad.
 *
 * The cookie holds names of our own ads and pages — nothing about the person.
 * Last tagged click wins: a later visit from another ad replaces it, a plain
 * visit (bookmark, typed address) leaves it alone. It lasts 30 days, which is
 * longer than Meta's 7-day click window on purpose: someone who taps an ad and
 * pays two weeks later still came from that ad.
 */

export const SOURCE_COOKIE = "brikc_src"
export const SOURCE_MAX_AGE = 60 * 60 * 24 * 30

/** URL parameter → the key stored on the order (see private.clean_attribution). */
export const SOURCE_PARAMS: Record<string, string> = {
  utm_source: "source",
  utm_medium: "medium",
  utm_campaign: "campaign",
  utm_term: "adset",
  utm_content: "ad",
  ad_id: "ad_id",
}

export type Attribution = Record<string, string>

/** The cookie's value, read on the server. Anything malformed is no source at all. */
export function readAttribution(raw: string): Attribution | null {
  if (!raw) return null
  try {
    const value = JSON.parse(decodeURIComponent(raw)) as unknown
    if (!value || typeof value !== "object" || Array.isArray(value)) return null
    const out: Attribution = {}
    for (const [key, v] of Object.entries(value)) {
      if (typeof v === "string" && v) out[key] = v.slice(0, 200)
    }
    return Object.keys(out).length ? out : null
  } catch {
    return null
  }
}
