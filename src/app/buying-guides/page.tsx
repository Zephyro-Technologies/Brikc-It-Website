import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { SectionHead } from "../../components/ui"
import { BUYING_GUIDES, BUYING_GUIDES_PATH, guidePath } from "../../content/buying-guides"
import { pageMetadata } from "../../lib/seo"

export const metadata: Metadata = pageMetadata({
  title: "Buying Guides, F1 and Car Models",
  description:
    "Help choosing a brick-built F1 or car model in Pakistan: gift ideas by budget, which F1 model to buy, and exactly how big a 1:8 model is.",
  path: BUYING_GUIDES_PATH,
})

export default function BuyingGuidesPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pt-12 pb-24 sm:px-6">
      <SectionHead
        as="h1"
        title="Buying guides"
        desc="Straight answers to the questions we get asked most before people order."
      />
      <ul className="space-y-4">
        {BUYING_GUIDES.map((g) => (
          <li key={g.slug}>
            <Link
              href={guidePath(g)}
              className="mat-btn flex items-center justify-between gap-4 rounded-3xl bg-white p-6 shadow-[var(--shadow-1)] hover:text-[var(--primary)]"
            >
              <span>
                <span className="font-display block text-xl" style={{ fontWeight: 700 }}>
                  {g.heading}
                </span>
                <span className="mt-1 block text-[var(--muted)]">{g.description}</span>
              </span>
              <ArrowRight className="h-5 w-5 flex-none" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
