import { NextResponse } from "next/server"
import { supabase } from "../../../lib/supabase/client"
import { wireLines } from "../../../lib/order-lines"
import { PaymentRefused, startOnlinePayment, type OnlinePayment } from "../../../lib/pay-online"
import { mayPayOnline } from "../../../lib/rapid-gateway"
import { SOURCE_COOKIE, readAttribution } from "../../../lib/attribution"

/**
 * Takes an order from the checkout form.
 *
 * Deliberately thin. It shapes the request and hands everything to the
 * `place_order` function in Postgres, which is where the real work happens:
 * validating the fields, checking each build is in the catalogue, in stock and
 * sold in the format asked for, and — the point of the exercise — pricing every
 * line from the database rather than trusting a number from the browser.
 *
 * So this route never sees a price and never computes a total. If it did, that
 * would be one more place a total could be wrong.
 *
 * Nothing here sends an email. The order's first status event, written inside
 * place_order, makes the database ask /api/emails for the payment details and
 * the owners' alert — the same path a manual order takes. See
 * src/lib/order-notifications.ts.
 */

/** Our own validation failures, raised with errcode 22023, are safe to show. */
const USER_ERROR = "22023"

/** One cookie's value from the request, or "" — Meta's _fbp and _fbc are set on brikc.it. */
function cookie(request: Request, name: string): string {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=")
    if (key === name) return value.join("=")
  }
  return ""
}

export async function POST(request: Request) {
  let body: Record<string, unknown>
  try {
    body = (await request.json()) as Record<string, unknown>
  } catch {
    return NextResponse.json({ error: "That request wasn't valid JSON." }, { status: 400 })
  }

  const str = (v: unknown) => (typeof v === "string" ? v : "")
  const customer = (body.customer ?? {}) as Record<string, unknown>
  const address = (body.address ?? {}) as Record<string, unknown>
  // Shaped by the same function /api/coupon uses, so the cart a discount was
  // quoted against is the cart that gets priced here.
  const lines = wireLines(body)

  // Online only while the gateway is on and this customer may use it — on the
  // sandbox that is the tester list, checked here rather than trusted from the
  // page (mayPayOnline). Anyone else's order is a transfer order.
  const wantsOnline = body.paymentMethod === "online"
  const online = wantsOnline && mayPayOnline(str(customer.email))

  if (lines.length === 0) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 400 })
  }

  const { data, error } = await supabase().rpc("place_order", {
    p_name: str(customer.name),
    p_email: str(customer.email),
    p_phone: str(customer.phone),
    p_line1: str(address.line1),
    p_line2: str(address.line2),
    p_city: str(address.city),
    p_province: str(address.province),
    p_postcode: str(address.postcode),
    p_lines: lines,
    // Which method is legitimate, and what it costs, is decided in the
    // database — this only carries the choice across.
    p_shipping_method: str(body.shippingMethod) || "standard",
    // The code, never the discount. place_order runs the same check the
    // preview ran and works the amount out again, so a code that expired
    // while the form was open is caught here rather than honoured.
    p_coupon: str(body.coupon),
    // Kept on the order and used only if it is paid: that is when the database
    // tells Meta about the purchase, and these are what let Meta connect it to
    // the ad click that started it. _fbc exists only for a visit that came from
    // an ad. Nothing here is sent anywhere by this route.
    p_fbp: cookie(request, "_fbp"),
    p_fbc: cookie(request, "_fbc"),
    p_client_ip: request.headers.get("cf-connecting-ip") ?? "",
    p_user_agent: request.headers.get("user-agent") ?? "",
    // Sent only for an online order, so a transfer order is the same call it
    // always was and works whether or not 20261016120000 is applied yet.
    ...(online && { p_payment_method: "online" }),
    // Where the visit came from — which ad, if it was one (src/lib/attribution.ts).
    // Cleaned again in the database: this is a cookie, and anyone can set one.
    p_attribution: readAttribution(cookie(request, SOURCE_COOKIE)),
  })

  if (error) {
    // A validation message is written for the shopper and goes straight back.
    // Anything else is a fault on our side and shouldn't leak its internals.
    if (error.code === USER_ERROR) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }
    console.error("place_order failed", error)
    return NextResponse.json(
      { error: "We couldn't place that order. Please try again, or message us and we'll sort it." },
      { status: 500 },
    )
  }

  const result = data as {
    number?: string
    total?: number
    shipping?: number
    discount?: number
    coupon?: string
  } | null
  if (!result?.number) {
    console.error("place_order returned nothing usable", data)
    return NextResponse.json({ error: "We couldn't place that order." }, { status: 500 })
  }

  const placed = {
    number: result.number,
    total: result.total ?? 0,
    shipping: result.shipping ?? 0,
    discount: result.discount ?? 0,
    coupon: result.coupon ?? "",
  }

  // Paying online: open the payment form's session now, so the confirmation
  // page can show it straight away. The order is placed whatever happens here —
  // if the session can't be opened, the page says so and offers transfer, and
  // /api/pay can try again.
  let payment: OnlinePayment | null = null
  let paymentError = wantsOnline && !online ? "Online payment isn't available for this order. Please pay by bank transfer." : ""
  if (online) {
    try {
      payment = await startOnlinePayment(result.number, str(customer.email))
    } catch (err) {
      paymentError =
        err instanceof PaymentRefused ? err.message : "Online payment couldn't be started just now."
      if (!(err instanceof PaymentRefused)) console.error(`Online payment for ${result.number}:`, err)
    }
  }

  return NextResponse.json({ ...placed, ...(wantsOnline && { payment, paymentError }) })
}
