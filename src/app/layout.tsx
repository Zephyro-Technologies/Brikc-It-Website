import { Suspense, type ReactNode } from "react"
import type { Metadata } from "next"
import localFont from "next/font/local"
import { CartProvider } from "../cart"
import { Nav, Footer, CartDrawer } from "../components/Layout"
import BlackFridayBar from "../components/BlackFridayBar"
import { bfLive } from "../lib/black-friday"
import { ScrollToTop } from "../components/ScrollToTop"
import MetaPixel from "../components/MetaPixel"
import { TrackVisit } from "../components/TrackVisit"
import { getDisplays, getSettings } from "../lib/shop"
import { ShopSettingsProvider } from "../lib/shop-settings"
import { BRAND, DEFAULT_IMAGE, HOME_TITLE, SITE_DESCRIPTION, SITE_URL, TITLE_TEMPLATE } from "../lib/seo"
import "./globals.css"

// The two typefaces, served from brikc.it itself rather than fonts.googleapis.com.
// The old CSS @import held every page blank for about a second on a phone while
// it fetched Google's stylesheet and then the fonts.
//
// The files are in the repo (src/app/fonts, Google's latin subset, both under
// the SIL Open Font License) rather than next/font/google, which downloads them
// during the build: when that download failed on Cloudflare the whole deploy
// failed with it. Each file is a variable font; it is declared once per weight
// the site used before, so a weight in between still snaps to the nearest one
// (font-semibold, 600, renders as 700) and nothing looks different.
const roboto = localFont({
  src: [
    { path: "./fonts/roboto-latin.woff2", weight: "300", style: "normal" },
    { path: "./fonts/roboto-latin.woff2", weight: "400", style: "normal" },
    { path: "./fonts/roboto-latin.woff2", weight: "500", style: "normal" },
    { path: "./fonts/roboto-latin.woff2", weight: "700", style: "normal" },
    { path: "./fonts/roboto-latin.woff2", weight: "900", style: "normal" },
  ],
  display: "swap",
  variable: "--font-roboto",
})
const robotoSlab = localFont({
  src: [
    { path: "./fonts/roboto-slab-latin.woff2", weight: "400", style: "normal" },
    { path: "./fonts/roboto-slab-latin.woff2", weight: "500", style: "normal" },
    { path: "./fonts/roboto-slab-latin.woff2", weight: "700", style: "normal" },
    { path: "./fonts/roboto-slab-latin.woff2", weight: "800", style: "normal" },
  ],
  display: "swap",
  variable: "--font-roboto-slab",
})

// The defaults every page starts from. Each indexable page sets its own title,
// description, canonical and preview through pageMetadata() in src/lib/seo.ts;
// what is here is the base URL those resolve against, the " | BrikcIt" suffix,
// and a preview for anything that sets none. No canonical here: a page that
// forgot its own would inherit "/" and tell Google it is the homepage.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: HOME_TITLE, template: TITLE_TEMPLATE },
  description: SITE_DESCRIPTION,
  applicationName: BRAND,
  icons: { icon: "/brand/icon.png", apple: "/brand/icon.png" },
  openGraph: {
    type: "website",
    siteName: BRAND,
    locale: "en_PK",
    images: [DEFAULT_IMAGE],
  },
  twitter: { card: "summary_large_image", images: [DEFAULT_IMAGE.url] },
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  // The announcement bar's text, the footer's Instagram handle, the threshold
  // the cards use to decide when to say "Only 2 left", and the Meta Pixel's id.
  // Prices live on the product, so the cart still depends on no store setting.
  // Whether there are displays decides whether the nav offers them at all.
  const [settings, displays] = await Promise.all([getSettings(), getDisplays()])
  const hasDisplays = displays.length > 0

  return (
    <html lang="en-PK" className={`${roboto.variable} ${robotoSlab.variable}`}>
      <body>
        <MetaPixel id={settings.metaPixelId} />
        <TrackVisit />
        <ShopSettingsProvider value={{ lowStockAt: settings.lowStockAt }}>
          <CartProvider>
            <Suspense fallback={null}>
              <ScrollToTop />
            </Suspense>
            <div className="min-h-screen bg-[var(--background)] text-[var(--foreground)]">
              {/* Rendered only inside the sale window, so pages built after
                  30 Nov never carry it. The component's own effect still takes
                  it down at midnight on HTML rendered before the end — an open
                  tab, or a prerendered page waiting on its rebuild. */}
              {bfLive() && <BlackFridayBar />}
              <Nav banner={settings.banner} hasDisplays={hasDisplays} />
              <CartDrawer />
              <main>{children}</main>
              <Footer instagram={settings.instagram} hasDisplays={hasDisplays} />
            </div>
          </CartProvider>
        </ShopSettingsProvider>
      </body>
    </html>
  )
}
