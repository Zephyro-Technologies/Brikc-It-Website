import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, BadgeCheck, Star } from "lucide-react"
import { ComingSoon, Reveal, SectionHead, ExploreMore, ProductCard } from "../components/ui"
import { DisplayCard } from "../components/DisplayCard"
import { Hero } from "../components/Hero"
import ReviewPhotos from "../components/ReviewPhotos"
import ReviewQuote from "../components/ReviewQuote"
import ReviewSlider from "../components/ReviewSlider"
import { money } from "../lib/money"
import type { Product } from "../data"
import { JsonLd } from "../components/JsonLd"
import { getCategories, getDisplays, getGuides, getProducts, getFeaturedReviews, getSettings } from "../lib/shop"
import { cardTag, fromPrice, productImage, subline } from "../lib/product-view"
import { imageProps, smallImage } from "../lib/media"
import { STEPS } from "../content/site"
import { COLLECTION_LINKS } from "../content/collections"
import { HOME_TITLE, SITE_DESCRIPTION, pageMetadata } from "../lib/seo"
import { siteJsonLd } from "../lib/structured-data"
import type { Guide, Review, StoreCategory } from "../data"

/**
 * A floor under the cache, not the way pages normally update.
 *
 * A save in the admin still rebuilds this page in seconds through
 * /api/revalidate — that is the fast path and it is unchanged. But with no
 * revalidate set at all, that call was the *only* thing that could ever change
 * this page: one wrong REVALIDATE_SECRET and the shop served deploy-time prices
 * for as long as nobody looked, while /checkout, which is dynamic, quoted the
 * real ones. An hour turns "stale until someone notices" into "stale for an
 * hour at most".
 *
 * It was sixty seconds until October 2026. Every page that is visited after
 * going stale is rebuilt through a Durable Object, which the free plan allows
 * about 28 hours of awake time a day across all of them; 33 pages each rebuilt
 * up to once a minute — by crawlers as much as shoppers — ran through that, and
 * Cloudflare blocked rebuilds for the rest of the day. An hour is sixty times
 * less of that, and saves still land in seconds. Pages that only read settings
 * use a day.
 */
export const revalidate = 3600

export const metadata: Metadata = pageMetadata({
  title: HOME_TITLE,
  description: SITE_DESCRIPTION,
  path: "/",
  absolute: true,
})

function BestSellers({ products }: { products: Product[] }) {
  const featured = products.filter((p) => p.featured).slice(0, 3)

  return (
    <section className="relative isolate overflow-hidden bg-[#0b0b0d] text-white">
      <div className="animated-gradient absolute inset-0 band-gradient opacity-90" />
      <div className="absolute -top-10 -left-24 h-72 w-72 rounded-full bg-[var(--primary)]/25 blur-3xl float-slow" />
      <div
        className="absolute -right-16 bottom-0 h-80 w-80 rounded-full bg-[var(--primary-2)]/20 blur-3xl float-slow"
        style={{ animationDelay: "1.5s" }}
      />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6">
        <Reveal>
          <div className="mb-10">
            {/* Action on the title's line, matching SectionHead. */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
              <h2
                className="font-display text-4xl tracking-tight sm:text-5xl lg:text-6xl"
                style={{ fontWeight: 800 }}
              >
                Best Sellers
              </h2>
              <Link
                href="/best-sellers"
                className="mat-btn sheen inline-flex flex-none items-center gap-2 rounded-full bg-white px-7 py-3.5 text-sm font-semibold text-[#0b0b0d] hover:bg-white/90"
              >
                Explore all best sellers
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <p className="mt-3 max-w-2xl text-lg text-white/60">
              The builds our collectors reach for most — fan-favourite frames, built to last.
            </p>
          </div>
        </Reveal>

        {featured.length === 0 ? (
          <ComingSoon onDark note="The first best sellers land as soon as the catalogue opens." />
        ) : (
        <div className="grid gap-6 md:grid-cols-3">
          {featured.map((p, i) => {
            const tag = cardTag(p)
            return (
              <Reveal key={p.slug} delay={i * 90}>
                <Link
                  href={`/shop/${p.slug}`}
                  className="mat-btn sheen group block h-full overflow-hidden rounded-3xl bg-gradient-to-b from-white/[0.09] to-white/[0.02] p-px ring-1 ring-white/10 transition hover:-translate-y-1.5 hover:ring-[var(--primary-2)]/50"
                >
                  <div className="flex h-full flex-col overflow-hidden rounded-[calc(1.5rem-1px)] bg-[#121114]">
                    <div className="relative overflow-hidden">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        {...imageProps(productImage(p), {
                          sizes: "(min-width: 1280px) 400px, (min-width: 768px) 33vw, 100vw",
                        })}
                        alt={p.name}
                        loading="lazy"
                        style={{ backgroundColor: "var(--foreground)" }}
                        className="h-56 w-full object-cover transition-transform duration-700 group-hover:scale-110"
                      />
                      {tag && (
                        <span className="absolute top-4 left-4 rounded-full bg-[linear-gradient(135deg,var(--primary),var(--primary-deep))] px-3 py-1 text-xs font-bold text-white shadow-lg">
                          {tag}
                        </span>
                      )}
                      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#121114] to-transparent" />
                    </div>
                    <div className="flex flex-1 flex-col p-5">
                      <h3 className="font-display text-lg" style={{ fontWeight: 700 }}>
                        {p.name}
                      </h3>
                      <p className="mt-1 text-sm text-white/50">{subline(p)}</p>
                      <div className="mt-auto flex items-center justify-between pt-4">
                        <span className="font-display text-xl" style={{ fontWeight: 800 }}>
                          <span className="text-sm font-normal text-white/50">from </span>
                          {money(fromPrice(p))}
                        </span>
                        <span className="text-sm font-semibold text-[var(--primary-2)] transition-transform group-hover:translate-x-1">
                          View →
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </Reveal>
            )
          })}
        </div>
        )}
      </div>
    </section>
  )
}

function ShopPreview({ products }: { products: Product[] }) {
  return (
    <section className="py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHead
            title="Shop"
            desc="Assembled or in the box, with an optional display frame — a taste of the collection."
            action={<ExploreMore to="/shop" label="Explore the full shop" />}
          />
        </Reveal>
        <nav aria-label="Collections" className="-mt-2 mb-7 flex flex-wrap gap-2.5">
          {COLLECTION_LINKS.map((c) => (
            <Link
              key={c.to}
              href={c.to}
              className="mat-btn rounded-full bg-white px-4 py-2 text-sm font-semibold shadow-[var(--shadow-1)] hover:text-[var(--primary)]"
            >
              {c.label}
            </Link>
          ))}
        </nav>
        {products.length === 0 ? (
          <ComingSoon note="The first builds are on their way." />
        ) : (
        <div className="grid grid-cols-2 gap-5 lg:grid-cols-4">
          {products.slice(0, 4).map((p, i) => (
            <Reveal key={p.slug} delay={i * 80}>
              <ProductCard product={p} />
            </Reveal>
          ))}
        </div>
        )}
      </div>
    </section>
  )
}

function DisplaysPreview({ displays }: { displays: Product[] }) {
  // No section at all until there is something in it — a homepage band that
  // only says "coming soon" reads as an unfinished site.
  if (displays.length === 0) return null

  return (
    <section className="bg-[var(--surface-2)] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHead
            title="Displays"
            desc="Frames, desks and the rest of the range."
            action={<ExploreMore to="/displays" label="Explore all displays" />}
          />
        </Reveal>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {displays.slice(0, 4).map((d, i) => (
            <Reveal key={d.slug} delay={i * 80}>
              <DisplayCard product={d} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  return (
    <section className="py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHead
            title="How it works"
            desc="From a box of bricks to a framed centrepiece — here's how your model comes to life."
            action={<ExploreMore to="/how-it-works" label="The full journey" />}
          />
        </Reveal>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 90}>
              <div className="relative h-full rounded-3xl border border-[var(--border)] bg-white p-7 shadow-[var(--shadow-1)]">
                <span
                  className="font-display text-5xl text-[var(--primary)]"
                  style={{ fontWeight: 800 }}
                >
                  {s.n}
                </span>
                <h3 className="font-display mt-2 text-xl" style={{ fontWeight: 700 }}>
                  {s.title}
                </h3>
                <p className="mt-2 text-[var(--muted)]">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

/**
 * What people said, with the build they said it about.
 *
 * The photograph is the product, never an avatar: the thing a shopper wants to
 * see beside "it arrived immaculate" is the thing that arrived. A review whose
 * build has since been deleted keeps its quote and its label and simply lays
 * out without the photograph, rather than falling back to a stock face.
 */
function Reviews({ reviews }: { reviews: Review[] }) {
  if (reviews.length === 0) return null

  return (
    <section className="bg-[var(--surface-2)] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHead
            title="Built to be shown off"
            desc="What collectors say once the build is on the wall."
          />
        </Reveal>
        {/* One Reveal round the row, not one per card: a card scrolled out of
            the row's sight would otherwise wait at opacity 0 until slid in. */}
        <Reveal>
          <ReviewSlider label="Customer reviews">
            {reviews.map((review, i) => (
              <ReviewCard key={`${review.name}-${review.build}-${i}`} review={review} />
            ))}
          </ReviewSlider>
        </Reveal>
      </div>
    </section>
  )
}

function ReviewCard({ review }: { review: Review }) {
  // What the reviewer photographed beats the catalogue shot — it is the build
  // in someone's actual room. The product image is the fallback for a review
  // that came with nothing attached.
  const video = review.media.find((m) => m.kind === "video")
  const photos = review.media.filter((m) => m.kind === "image").map((m) => m.url)
  const photo = photos[0] ?? review.image

  const hero = video ? (
    // eslint-disable-next-line jsx-a11y/media-has-caption
    <video
      src={video.url}
      controls
      preload="metadata"
      // A poster is one address with no srcset, so a catalogue photo goes in
      // as its 640 copy. A reviewer's own photo is on Supabase and has none.
      poster={photo ? smallImage(photo) : undefined}
      className="h-40 w-full bg-black object-cover"
    />
  ) : photos.length > 0 ? (
    <ReviewPhotos photos={photos} name={review.name} />
  ) : photo ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      {...imageProps(photo, {
        sizes: "(min-width: 1280px) 400px, (min-width: 1024px) 33vw, (min-width: 768px) 50vw, 85vw",
      })}
      alt={review.build}
      loading="lazy"
      className="h-40 w-full object-cover transition-transform duration-500 group-hover:scale-105"
    />
  ) : (
    // Nothing to show, and the band is kept anyway: every card in the slider
    // has the same shape, so the row is one height and a two-line review
    // doesn't sit beside a card a photograph taller. The header's black, and
    // the one red, as the page's own chrome is.
    <div
      aria-hidden
      className="flex h-40 w-full items-center justify-center bg-[linear-gradient(180deg,#0b0b0d_0%,#121114_100%)]"
    >
      {/* Pushed down: the glyph sits at the top of its line box, so centring
          the box leaves the mark high. */}
      <span
        className="font-display translate-y-[0.3em] text-8xl leading-none text-[var(--primary-2)]"
        style={{ fontWeight: 800 }}
      >
        &ldquo;
      </span>
    </div>
  )

  // A video needs its own clicks, and so does a reviewer's photograph — it
  // opens full size. Either way the card is not also a link: a button inside an
  // anchor is a fight the anchor wins. The build's name in the caption is the
  // link instead. A card showing only the catalogue shot stays a link whole.
  const whole = Boolean(review.slug) && !video && photos.length === 0

  const build =
    review.slug && !whole ? (
      <Link
        href={`/shop/${review.slug}`}
        className="font-semibold text-[var(--foreground)] underline-offset-2 hover:underline"
      >
        {review.build}
      </Link>
    ) : (
      review.build
    )

  const body = (
    <>
      <div className="relative overflow-hidden">{hero}</div>
      <div className="flex flex-1 flex-col p-7">
        <div className="flex items-center gap-2">
          <Stars rating={review.rating} />
          {review.verified && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-[11px] font-semibold text-[var(--muted)]">
              <BadgeCheck className="h-3.5 w-3.5 text-[var(--primary)]" />
              Verified purchase
            </span>
          )}
        </div>
        <ReviewQuote
          text={review.text}
          name={review.name}
          caption={[review.handle, review.build].filter(Boolean).join(" · ")}
          inLink={whole}
        />
        <div className="mt-6 border-t border-[var(--border)] pt-4">
          <p className="font-semibold">{review.name}</p>
          <p className="mt-0.5 text-sm text-[var(--muted)]">
            {review.handle}
            {review.handle && review.build ? " · " : ""}
            {build}
          </p>
        </div>
      </div>
    </>
  )

  const shell =
    "group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-[var(--shadow-1)]"

  return whole ? (
    <Link
      href={`/shop/${review.slug}`}
      className={`mat-btn ${shell} hover:-translate-y-1 hover:shadow-[var(--shadow-2)]`}
    >
      {body}
    </Link>
  ) : (
    <div className={shell}>{body}</div>
  )
}

/** Five stars, the earned ones filled. The count is 1–5; the database enforces it. */
function Stars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          aria-hidden
          className={`h-4 w-4 ${
            n <= rating
              ? "fill-[var(--primary)] text-[var(--primary)]"
              : "fill-[var(--border)] text-[var(--border)]"
          }`}
        />
      ))}
    </div>
  )
}

/** The guides, previewed. Their writing lives on /booklets/<slug>. */
function BookletsPreview({ guides }: { guides: Guide[] }) {
  return (
    <section className="border-t border-[var(--border)] bg-[var(--surface-2)] py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <Reveal>
          <SectionHead
            title="Booklet Guides"
            desc="Step-by-step build, framing and lighting guides for every model."
            action={<ExploreMore to="/booklets" label="Explore all guides" />}
          />
        </Reveal>
        {guides.length === 0 ? (
          <ComingSoon note="Build, framing and lighting guides are being written." />
        ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {guides.map((g, i) => (
            <Reveal key={g.slug} delay={i * 70}>
              <Link
                href={`/booklets/${g.slug}`}
                className="mat-btn flex items-center gap-4 rounded-3xl bg-white px-5 py-5 shadow-[var(--shadow-1)] hover:-translate-y-0.5 hover:shadow-[var(--shadow-2)]"
              >
                <span className="grid h-12 w-12 flex-none place-items-center rounded-2xl bg-[var(--surface-2)] text-xl">
                  {g.icon}
                </span>
                <span className="flex-1">
                  <span className="font-display block text-lg" style={{ fontWeight: 700 }}>
                    {g.title}
                  </span>
                  <span className="text-sm text-[var(--muted)]">{g.pages}-page guide</span>
                </span>
                <ArrowRight className="h-5 w-5 flex-none text-[var(--muted)]" />
              </Link>
            </Reveal>
          ))}
        </div>
        )}
      </div>
    </section>
  )
}

export default async function Home() {
  // Independent reads — fire them together rather than in series.
  const [products, categories, displays, guides, reviews, settings] = await Promise.all([
    getProducts(),
    getCategories(),
    getDisplays(),
    getGuides(),
    getFeaturedReviews(),
    getSettings(),
  ])

  return (
    <>
      {/* The shop and the site's name, for search results. Here rather than in
          the layout because Google reads both from the homepage. */}
      <JsonLd data={siteJsonLd(settings.instagram)} />
      <Hero categories={categories} />
      <BestSellers products={products} />
      <ShopPreview products={products} />
      <DisplaysPreview displays={displays} />
      <HowItWorks />
      <Reviews reviews={reviews} />
      <BookletsPreview guides={guides} />
    </>
  )
}
