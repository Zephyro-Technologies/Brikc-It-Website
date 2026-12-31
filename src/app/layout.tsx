import { Suspense, type ReactNode } from "react"
import type { Metadata } from "next"
import { Roboto, Roboto_Slab } from "next/font/google"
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
// it fetched Google's stylesheet and then the fonts. Same weights as before, so
// nothing looks different: font-semibold (600) still resolves to 700.
const roboto = Roboto({
  subsets: ["latin"],
  weight: ["300", "400", "500", "700", "900"],
  display: "swap",
  variable: "--font-roboto",
})
const robotoSlab = Roboto_Slab({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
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
