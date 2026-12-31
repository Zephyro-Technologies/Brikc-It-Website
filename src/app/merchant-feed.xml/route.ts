import { getProducts } from "../../lib/shop"
import { isSellable, soldFormats } from "../../lib/product-view"
import { largeImage } from "../../lib/media"
import { BRAND, absoluteUrl, metaText } from "../../lib/seo"
import type { Product } from "../../data"

/**
 * /merchant-feed.xml: the catalogue as a Google Merchant Center product feed
 * (RSS 2.0 with the g: namespace), fetched by Merchant Center on a schedule so
 * the free Shopping listings follow the admin without anyone uploading a file.
 *
 * One item per build, at the price its page shows before anything is picked:
 * the first format it is sold in (product-view soldFormats, as
 * ProductDetailView does), or a bundle's one price. Merchant Center checks the
 * landing page against the feed and disapproves any item whose price differs,
 * so this must stay the same number the page opens on. Frames are extras on the
 * page and are left out here.
 *
 * The brand is the shop, never LEGO: Merchant Center treats a brand claim on a
 * product the maker didn't make as counterfeit, and suspends the account for
 * it. Titles keep the admin's name, minus the " · " and trademark signs.
 *
 * Rebuilt by the same revalidation as the product pages (revalidate-paths.ts),
 * with an hourly floor.
 */
export const revalidate = 3600

const xml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const clean = (name: string) =>
  name.replace(/\s*·\s*/g, " ").replace(/[™®]/g, "").replace(/\s+/g, " ").trim()

function openingPrice(p: Product): number {
  if (p.kind === "bundle") return p.bundlePrice
  const first = soldFormats(p)[0]
  return first ? p.prices[first] : 0
}

function item(p: Product): string | null {
  const price = openingPrice(p)
  const images = p.images.filter(Boolean).map((i) => largeImage(i))
  if (price <= 0 || images.length === 0) return null
  const description = metaText(p.description, 4900) || metaText(p.blurb, 4900) || clean(p.name)
  const fields: [string, string][] = [
    ["g:id", p.slug],
    ["g:title", clean(p.name).slice(0, 150)],
    ["g:description", description],
    ["g:link", absoluteUrl(`/shop/${p.slug}`)],
    ["g:image_link", images[0]],
    ...images.slice(1, 11).map((i): [string, string] => ["g:additional_image_link", i]),
    ["g:availability", isSellable(p) ? "in_stock" : "out_of_stock"],
    ["g:price", `${price} PKR`],
    ["g:condition", "new"],
    ["g:brand", BRAND],
    ["g:identifier_exists", "no"],
    ["g:google_product_category", "Toys & Games > Toys > Building Toys > Construction Set Toys"],
    ["g:product_type", [p.category, p.scale].filter(Boolean).join(" > ")],
  ]
  const shipping = "<g:shipping><g:country>PK</g:country><g:price>0 PKR</g:price></g:shipping>"
  return `<item>${fields
    .filter(([, v]) => v)
    .map(([k, v]) => `<${k}>${xml(v)}</${k}>`)
    .join("")}${shipping}</item>`
}

export async function GET() {
  const products = (await getProducts()).filter((p) => p.kind === "model" || p.kind === "bundle")
  const items = products.map(item).filter(Boolean).join("\n")
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
<channel>
<title>${xml(BRAND)}</title>
<link>${absoluteUrl("/")}</link>
<description>${xml(BRAND)} catalogue</description>
${items}
</channel>
</rss>
`
  return new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } })
}
