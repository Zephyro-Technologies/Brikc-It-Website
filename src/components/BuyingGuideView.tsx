import Link from "next/link";
import { getProducts, getSettings } from "../lib/shop";
import { fromPrice, isSellable } from "../lib/product-view";
import { absoluteUrl } from "../lib/seo";
import { breadcrumbJsonLd } from "../lib/structured-data";
import {
  BUYING_GUIDES,
  BUYING_GUIDES_PATH,
  guidePath,
  type BuyingGuide,
  type GuideFacts,
} from "../content/buying-guides";
import { COLLECTION_LINKS } from "../content/collections";
import type { Product } from "../data";
import { ProductCard, SectionHead } from "./ui";
import { Faq } from "./Faq";
import { JsonLd } from "./JsonLd";

/**
 * One buying guide: the short answer, then sections of text, each with the
 * live cards of the builds it talks about, then the questions. The words live
 * in content/buying-guides.ts; this fills in the prices and lays it out.
 */

function withDays(leadTime: string): string {
  const t = leadTime.trim();
  return /^\d+(\s*[-–]\s*\d+)?$/.test(t) ? `${t} days` : t;
}

const rupees = (n: number) => `Rs ${n.toLocaleString("en-PK")}`;

export function factsFor(
  products: Product[],
  lead: { standard: string; framed: string },
): GuideFacts {
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const prices = (slugs: string[]) =>
    slugs
      .map((s) => bySlug.get(s))
      .filter((p): p is Product => !!p && isSellable(p))
      .map(fromPrice)
      .filter((n) => n > 0);
  return {
    from: (slugs) => {
      const p = prices(slugs);
      return p.length ? rupees(Math.min(...p)) : "";
    },
    range: (slugs) => {
      const p = prices(slugs);
      if (!p.length) return "";
      const lo = Math.min(...p);
      const hi = Math.max(...p);
      return lo === hi ? rupees(lo) : `${rupees(lo)} to ${rupees(hi)}`;
    },
    dispatch: withDays(lead.standard),
    dispatchFramed: withDays(lead.framed),
  };
}

export async function BuyingGuideView({ guide: g }: { guide: BuyingGuide }) {
  const [all, settings] = await Promise.all([getProducts(), getSettings()]);
  const facts = factsFor(all, settings.leadTimes);
  const bySlug = new Map(all.map((p) => [p.slug, p]));
  const sections = g.sections(facts);
  const faqs = g.faqs(facts);
  const others = BUYING_GUIDES.filter((o) => o.slug !== g.slug);

  // Buyable first under each section; a build that's gone from the catalogue
  // simply drops out rather than breaking the page.
  const picksFor = (slugs: string[] = []) =>
    slugs
      .map((s) => bySlug.get(s))
      .filter((p): p is Product => !!p)
      .sort((a, b) => Number(isSellable(b)) - Number(isSellable(a)));

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Buying guides", path: BUYING_GUIDES_PATH },
            { name: g.heading, path: guidePath(g) },
          ]),
          {
            "@context": "https://schema.org",
            "@type": "Article",
            headline: g.heading,
            description: g.description,
            mainEntityOfPage: absoluteUrl(guidePath(g)),
            author: {
              "@type": "Organization",
              name: "BrikcIt",
              url: absoluteUrl("/"),
            },
            publisher: {
              "@type": "Organization",
              name: "BrikcIt",
              url: absoluteUrl("/"),
            },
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

      <article>
        <section className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
          <div className="mx-auto max-w-3xl">
            <nav
              aria-label="Breadcrumb"
              className="mb-6 text-sm text-[var(--muted)]"
            >
              <Link href="/" className="hover:text-[var(--primary)]">
                Home
              </Link>
              <span className="mx-2">/</span>
              <Link
                href={BUYING_GUIDES_PATH}
                className="hover:text-[var(--primary)]"
              >
                Buying guides
              </Link>
            </nav>
            <SectionHead as="h1" title={g.heading} desc={g.lede(facts)} />
          </div>
        </section>

        {sections.map((s) => {
          const picks = picksFor(s.picks);
          return (
            <section
              key={s.heading}
              className="mx-auto max-w-7xl px-4 py-8 sm:px-6"
            >
              <div className="mx-auto max-w-3xl">
                <h2
                  className="font-display text-2xl tracking-tight"
                  style={{ fontWeight: 700 }}
                >
                  {s.heading}
                </h2>
                {s.paragraphs.map((t) => (
                  <p
                    key={t}
                    className="mt-3 text-lg leading-relaxed text-[var(--muted)]"
                  >
                    {t}
                  </p>
                ))}
              </div>
              {picks.length > 0 && (
                <div className="mt-6 grid grid-cols-2 gap-5 lg:grid-cols-4">
                  {picks.map((p) => (
                    <ProductCard key={p.slug} product={p} />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </article>

      <Faq items={faqs} />

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <h2 className="font-display text-xl" style={{ fontWeight: 700 }}>
          More to read and browse
        </h2>
        <div className="mt-4 flex flex-wrap gap-3">
          {[
            ...others.map((o) => ({ label: o.heading, to: guidePath(o) })),
            ...COLLECTION_LINKS,
          ].map((l) => (
            <Link
              key={l.to}
              href={l.to}
              className="mat-btn rounded-full bg-white px-5 py-2.5 text-sm font-semibold shadow-[var(--shadow-1)] hover:text-[var(--primary)]"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
