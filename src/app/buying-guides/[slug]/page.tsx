import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { BuyingGuideView } from "../../../components/BuyingGuideView"
import { BUYING_GUIDES, guidePath } from "../../../content/buying-guides"
import { pageMetadata } from "../../../lib/seo"

/** A floor under the cache; see the note in src/app/page.tsx. */
export const revalidate = 3600
export const dynamicParams = false

export function generateStaticParams() {
  return BUYING_GUIDES.map((g) => ({ slug: g.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const g = BUYING_GUIDES.find((x) => x.slug === slug)
  if (!g) return { title: "Guide not found" }
  return pageMetadata({ title: g.title, description: g.description, path: guidePath(g) })
}

export default async function BuyingGuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const g = BUYING_GUIDES.find((x) => x.slug === slug)
  if (!g) notFound()
  return <BuyingGuideView guide={g} />
}
