import Link from "next/link"
import type { Metadata } from "next"
import { getProducts, getSettings } from "../lib/shop"
import { fromPrice, isSellable } from "../lib/product-view"
import { absoluteUrl, pageMetadata } from "../lib/seo"
import { breadcrumbJsonLd } from "../lib/structured-data"
import { COLLECTION_LIST, type Collection, type CollectionStats } from "../content/collections"
import type { Product } from "../data"
import { ComingSoon, ExploreMore, ProductCard, SectionHead } from "./ui"
import { Faq } from "./Faq"
import { JsonLd } from "./JsonLd"

/**
 * One landing page: a heading, the matching builds, then words of its own and
 * the questions people ask. The copy lives in content/collections.ts; this only
 * lays it out and fills in the live figures.
 */

export function collectionMetadata(c: Collection): Metadata {
  return pageMetadata({ title: c.title, description: c.description, path: c.path })
}

function withDays(leadTime: string): string {
  const t = leadTime.trim()
  return /^\d+(\s*[-–]\s*\d+)?$/.test(t) ? `${t} days` : t
}

function statsFor(products: Product[], lead: { standard: string; framed: string }): CollectionStats {
  const prices = products.filter(isSellable).map(fromPrice).filter((n) => n > 0)
  const leds = products.map((p) => (p.frame.offered ? p.frame.led : 0)).filter((n) => n > 0)
  return {
    count: products.length,
    from: prices.length ? Math.min(...prices) : 0,
    ledFrom: leds.length ? Math.min(...leds) : 0,
    dispatch: withDays(lead.standard),
    dispatchFramed: withDays(lead.framed),
  }
}

export async function CollectionView({ collection: c }: { collection: Collection }) {
  const [all, settings] = await Promise.all([getProducts(), getSettings()])

  // Buyable first, then the collection's own lead (the big 1:8 cars on the F1
  // pages), otherwise the shop's order. Sold-out builds stay, at the end: they
  // still belong on the page, and their product pages still rank.
  const products = all
    .filter((p) => p.kind !== "display" && c.matches(p))
    .map((p, i) => ({ p, i }))
    .sort(
      (a, b) =>
        Number(isSellable(b.p)) - Number(isSellable(a.p)) ||
        Number(c.leadWith?.(b.p) ?? 0) - Number(c.leadWith?.(a.p) ?? 0) ||
        a.i - b.i,
    )
    .map(({ p }) => p)

  const stats = statsFor(products, settings.leadTimes)
  const faqs = c.faqs(stats)
  const others = COLLECTION_LIST.filter((o) => o.path !== c.path)

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: c.heading, path: c.path },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: c.heading,
            itemListElement: products.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: absoluteUrl(`/shop/${p.slug}`),
              name: p.name,
            })),
          },
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqs.map((f) => ({
              "@type": "Question",
              name: f.q,
              acceptedAnswer: { "@type": "Answer", text: f.a },
            })),
          },
        ]}
      />

      <section className="mx-auto max-w-7xl px-4 pt-12 pb-8 sm:px-6">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-[var(--muted)]">
          <Link href="/" className="hover:text-[var(--primary)]">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-[var(--foreground)]">{c.heading}</span>
        </nav>
        <SectionHead
          as="h1"
          title={c.heading}
          desc={c.lede(stats)}
          action={<ExploreMore to="/shop" label="See the full shop" />}
        />

        {products.length === 0 ? (
          <ComingSoon note="New builds for this collection are on their way." />
        ) : (
          <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
            {products.map((p) => (
              <ProductCard key={p.slug} product={p} />
            ))}
          </div>
        )}
      </section>

      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <div className="space-y-8">
          {c.body(stats).map((b) => (
            <div key={b.heading}>
              <h2 className="font-display text-2xl tracking-tight" style={{ fontWeight: 700 }}>
                {b.heading}
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-[var(--muted)]">{b.text}</p>
            </div>
          ))}
        </div>
      </section>

      <Faq items={faqs} />

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <h2 className="font-display text-xl" style={{ fontWeight: 700 }}>
          More to explore
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {others.map((o) => (
            <Link
              key={o.path}
              href={o.path}
              className="mat-btn rounded-full bg-white px-5 py-2.5 text-sm font-semibold shadow-[var(--shadow-1)] hover:text-[var(--primary)]"
            >
              {o.heading}
            </Link>
          ))}
          <Link
            href="/best-sellers"
            className="mat-btn rounded-full bg-white px-5 py-2.5 text-sm font-semibold shadow-[var(--shadow-1)] hover:text-[var(--primary)]"
          >
            Best sellers
          </Link>
        </div>
      </section>
    </>
  )
}
