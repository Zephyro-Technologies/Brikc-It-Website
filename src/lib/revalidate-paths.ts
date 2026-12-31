import { getDisplays, getGuides, getProductSlugs } from "./shop"
import { COLLECTION_LIST } from "../content/collections"
import { BUYING_GUIDES, guidePath } from "../content/buying-guides"

/**
 * Which pages a row change makes stale.
 *
 * This lives in the storefront, next to the routes, because the storefront is
 * the only thing that knows what each page reads. The admin kept its own copy
 * of this map and it drifted — a rename revalidated the dead URL, a stocktake
 * missed the display a variant rolls up into, marking an order paid moved stock
 * and rebuilt nothing. Every one of those was the same bug: a caller being
 * asked to remember a page it had no reason to know about.
 *
 * So the caller now says what changed, not what to rebuild, and this answers.
 */

export type Change = {
  table: string
  op?: "INSERT" | "UPDATE" | "DELETE"
  /** Which kind of product, for the tables that carry products. */
  kind?: "model" | "display" | "bundle" | null
  slug?: string | null
  /** The slug before a rename — its page has to go too, or the old URL lingers. */
  oldSlug?: string | null
}

const HOME = "/"
const BEST_SELLERS = "/best-sellers"
/** The landing pages that list builds by kind: they change whenever a build does. */
const COLLECTIONS = COLLECTION_LIST.map((c) => c.path)
/** The buying guides quote live prices and show product cards, so they follow builds too. */
const ARTICLES = BUYING_GUIDES.map(guidePath)
const DISPLAYS = "/displays"
const BOOKLETS = "/booklets"
const GUIDES = "/guides"
// Names every build and booklet, so one arriving, going or being renamed
// changes it. Prices are not in it, but it rides along when everything goes.
const SITEMAP = "/sitemap.xml"
/** The Merchant Center feed: prices and stock, so it follows every build change. */
const FEED = "/merchant-feed.xml"
// The written pages. They read the Instagram handle, the lead times and the
// hand-delivery towns from settings, and every page carries the footer.
const WRITTEN = ["/contact", "/how-it-works", "/shipping-policy", "/refund-policy", "/terms", "/privacy"]

// /shop is deliberately absent everywhere below. It awaits searchParams, so it
// renders per request and is never cached — asking to rebuild it is a no-op.

/** Every page that reads the catalogue or the settings. Used when that is the honest answer. */
async function everything(): Promise<string[]> {
  const [models, displays, guides] = await Promise.all([
    getProductSlugs(),
    getDisplays(),
    getGuides(),
  ])
  return [
    HOME,
    BEST_SELLERS,
    ...COLLECTIONS, ...ARTICLES,
    DISPLAYS,
    BOOKLETS,
    GUIDES,
    SITEMAP,
    FEED,
    ...WRITTEN,
    ...models.map((s) => `/shop/${s}`),
    ...displays.map((d) => `/displays/${d.slug}`),
    ...guides.map((g) => `/booklets/${g.slug}`),
  ]
}

async function productPages(change: Change): Promise<string[]> {
  const slugs = [change.slug, change.oldSlug].filter((s): s is string => !!s)
  // Every page's nav offers Displays only while there is at least one, so a
  // display arriving or going can change the header on all of them. The
  // renamed-away slug is added because everything() only knows live ones.
  if (change.kind === "display") {
    return [...(await everything()), ...slugs.map((s) => `/displays/${s}`)]
  }
  // A bundle lives in the shop grid and has a page there, but it is not a
  // build you assemble, so it never appears on /guides.
  if (change.kind === "bundle") {
    return [HOME, BEST_SELLERS, ...COLLECTIONS, ...ARTICLES, SITEMAP, FEED, ...slugs.map((s) => `/shop/${s}`)]
  }
  // GUIDES lists every model by name and photograph whether or not it has a
  // manual yet, so a build arriving, being renamed, or having its PDF swapped
  // changes that page as surely as it changes the catalogue.
  return [HOME, BEST_SELLERS, ...COLLECTIONS, ...ARTICLES, GUIDES, SITEMAP, FEED, ...slugs.map((s) => `/shop/${s}`)]
}

export async function pathsFor(change: Change): Promise<string[]> {
  switch (change.table) {
    // A variant is priced and counted on its own but has no page of its own —
    // it shows up on the display it belongs to, whose slug the caller resolved.
    case "products":
    case "product_variants":
      return await productPages(change)

    // The chips on the homepage come from here, and so does the category name
    // on every build's page. A rename cascades to the builds carrying it, so
    // this is genuinely wider than the row that changed.
    case "categories":
      return [HOME, BEST_SELLERS, ...COLLECTIONS, ...ARTICLES, FEED, ...(await getProductSlugs()).map((s) => `/shop/${s}`)]

    // Lead times, the low-stock threshold every card reads, and the Instagram
    // handle in the footer of every page. There is no narrower answer.
    case "settings":
      return everything()

    case "faqs":
      return [BOOKLETS]

    // The homepage's social proof, and now also the build's own page, which is
    // why the trigger sends a slug rather than just the table name.
    case "reviews": {
      const slugs = [change.slug, change.oldSlug].filter((s): s is string => !!s)
      return [HOME, ...slugs.map((s) => `/shop/${s}`)]
    }

    // A chapter is the writing itself, and it only appears on the guide's page.
    case "guides":
    case "guide_chapters": {
      const slugs = [change.slug, change.oldSlug].filter((s): s is string => !!s)
      return [HOME, BOOKLETS, SITEMAP, ...slugs.map((s) => `/booklets/${s}`)]
    }

    default:
      return []
  }
}
