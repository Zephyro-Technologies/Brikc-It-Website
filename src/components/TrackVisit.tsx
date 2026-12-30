"use client"

import { useEffect } from "react"
import { SOURCE_COOKIE, SOURCE_MAX_AGE, SOURCE_PARAMS, readAttribution, type Attribution } from "../lib/attribution"

/**
 * Remembers where this visit came from, for the order it may end in — see
 * src/lib/attribution.ts for why and what is kept.
 *
 * Runs once per page load, which is when a visitor arrives: the root layout
 * stays mounted across the shop's own navigation, and none of our links carry
 * utm tags or Meta's click id. Renders nothing.
 */
export function TrackVisit() {
  useEffect(() => {
    try {
      const query = new URLSearchParams(window.location.search)
      const tagged: Attribution = {}
      for (const [param, key] of Object.entries(SOURCE_PARAMS)) {
        const value = query.get(param)?.trim()
        if (value) tagged[key] = value.slice(0, 200)
      }
      // Meta adds fbclid to every tap from Facebook or Instagram — an ad, or a
      // link in a post or bio. Its value is useless to us; that it was there isn't.
      const click = query.has("fbclid")

      let referrer = ""
      try {
        const host = document.referrer ? new URL(document.referrer).hostname : ""
        if (host && !host.endsWith("brikc.it") && host !== window.location.hostname) referrer = host
      } catch {}

      const existing = readAttribution(cookieValue(SOURCE_COOKIE))
      const isTagged = Object.keys(tagged).length > 0 || click
      // A tagged arrival always wins (last click). An untagged one from another
      // site is kept only if nothing better is already remembered.
      if (!isTagged && (existing || !referrer)) return

      const value: Attribution = {
        ...tagged,
        ...(click && { click: "true" }),
        landing: window.location.pathname.slice(0, 200),
        ...(referrer && { referrer }),
        at: new Date().toISOString(),
      }
      const secure = window.location.protocol === "https:" ? "; Secure" : ""
      document.cookie = `${SOURCE_COOKIE}=${encodeURIComponent(JSON.stringify(value))}; Max-Age=${SOURCE_MAX_AGE}; Path=/; SameSite=Lax${secure}`
    } catch {
      // Never worth breaking a page over.
    }
  }, [])
  return null
}

function cookieValue(name: string): string {
  for (const part of document.cookie.split(";")) {
    const [key, ...value] = part.trim().split("=")
    if (key === name) return value.join("=")
  }
  return ""
}
