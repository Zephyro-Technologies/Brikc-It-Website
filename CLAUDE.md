# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

```bash
npm install            # node_modules is not checked in and may be absent
npm run dev            # dev server
npm run build          # production build — needs Supabase reachable (see below)
npm run start          # serve the production build
npx tsc --noEmit       # the only check there is: no test suite, no ESLint config
npm run cf:preview     # build for Workers and run it locally in workerd
npm run cf:deploy      # build and deploy the Worker (never `wrangler deploy` — see below)
```

There are no tests and no linter. The `eslint-disable-next-line @next/next/no-img-element`
comments scattered through the components are inherited habit, not a configured rule.

`npm run build` needs a working Supabase connection and `NEXT_PUBLIC_SUPABASE_*` in
`.env.local`: `/` and every `/shop/[slug]` are prerendered from the database, and
`generateStaticParams` reads the product slugs. A missing key fails the build rather than
producing an empty shop — `unwrap()` in `src/lib/shop.ts` throws on Supabase errors on purpose.

Deploy with `opennextjs-cloudflare deploy`, not `wrangler deploy`: only the adapter's deploy
step seeds the prerendered pages into the R2 cache.

## Architecture

Next.js 16 App Router + React 19 + Tailwind v4, deployed as a Cloudflare Worker via
`@opennextjs/cloudflare`. Supabase (Postgres) is the source of truth; a separate admin panel
repo writes to the same database and pokes this app to rebuild pages.

### The money invariant

**No total that the shop acts on is ever computed in the browser, and no price crosses the
wire from it.** This is the design constraint the checkout is built around; don't relax it.

- `src/components/CheckoutView.tsx` sends `/api/orders` only `{ slug, format, qty }` per line,
  plus customer, address and `shippingMethod`.
- `src/app/api/orders/route.ts` is deliberately thin — it shapes the request and calls the
  `place_order` RPC. It never sees a price and never adds anything up.
- `place_order` (in Postgres, not this repo) reprices every line from the product's own
  per-format price, checks stock, format availability and delivery eligibility, and returns
  `{ number, total, shipping }`. `anon` has no insert privilege on `orders` at all — only
  EXECUTE on that function.
- Errors with errcode `22023` are validation messages written for the shopper and are
  forwarded verbatim; anything else is logged and replaced with a generic message.

Totals rendered on screen are recomputed from the live catalogue (`priced` in `CheckoutView`),
never from the cart's stored `unitPrice` — a cart in localStorage can be carrying last week's
price, and the screen has to agree with what the database will charge.

### Where data comes from

- `src/lib/shop.ts` is the **only** place that reads Supabase. Every function maps rows into
  the shapes in `src/data.ts`, so the components never see database column names.
- `src/data.ts` holds the types and the pure helpers (`fromPrice`, `cityQualifies`,
  `canCheckout`). It is no longer a catalogue and no longer holds copy.
- `src/content/` is what is left of copy with no admin screen: `site.ts` (nav and the
  how-it-works steps) and `displays.ts` (only the three promises under the `/displays` grid).
  The frame finishes, the booklet guides and the announcement bar used to live here and are
  now admin-managed — check the database before assuming a page's content is in the repo.
- **The announcement bar is `settings.banner`**, passed to `<Nav>` by the root layout.
  Empty means no bar at all, which is this table's idiom for off — the same way clearing the
  hand-delivery towns withdraws that option — so there is no second `banner_on` to disagree
  with the text. A CHECK caps it at 160 characters because it is one centred line in a thin
  strip, and the admin's counter mirrors that number.
- `src/lib/markdown.tsx` draws a product description. It is Markdown now — paragraphs, headings,
  bullet and numbered lists, rules, bold, italic, links and images, and nothing else. Written by hand
  rather than pulled in, because a library is a lot of code running over text from the admin. React
  escapes text nodes but **not** `href` and `src`, so every URL goes through `safeUrl()`, which allows
  only http, https, mailto and real paths — `//host/x` is not a path, it is protocol-relative, and is
  refused. It reads **line by line**, as Markdown does: a heading or a list can follow a paragraph or
  an image with no blank line between. `repairSplitEmphasis()` mends "**Headline\n**" and
  "## **Title\n## **" — what the admin's buttons wrote before `markdown-edit.ts` there kept markers on
  the words — so descriptions saved that way still render. Closers and link brackets are indexed once
  per block, never scanned for from each opener: unclosed markers made that quadratic, and 20,000 of
  them took seven seconds. **No regex lookbehind** — it runs in the browser, and Safari before 16.4
  can't parse one, which would take the product page down.
- A product may carry up to two videos. A pasted link is never stored as a link: only the provider and
  the video's id are kept, and `embedUrl()` builds the player address from those, so nothing anybody
  types can reach an iframe. The database checks the same shapes, because a form check protects
  nobody who writes to the table another way.
- **Media is on R2, not Supabase storage.** What the admin uploads — product photos, category
  covers and description images, product videos, assembly manuals — is in the R2 bucket
  `brikc-it-media`, served on its own custom domain, `https://media.brikc.it`, with no Worker in
  the path. The key keeps the Supabase layout, `<bucket>/<YYYY>/<uuid>.<ext>` with `<bucket>` one of
  `product-images`, `content-images`, `product-videos`, `product-manuals`, so moving an old file was
  a prefix swap on its URL. It moved because every card downloaded the full photograph — up to
  2800px of WebP, most of a megabyte, for a square three hundred pixels wide — and that ran
  Supabase's cached egress past twice the free allowance. So the admin also writes two copies of
  every photo when it uploads it, `<key minus extension>.w640.webp` and `.w1280.webp`, that width
  or narrower, never upscaled. Their names are derived and nothing about them is stored:
  `src/lib/media.ts` works them out from the URL, and `imageProps()` is what every `<img>` of a
  catalogue photo spreads, giving a `srcSet` only for an address on the media origin — anything
  still on Supabase, or pasted in from elsewhere, is drawn as written. The Lightbox gets the
  originals; `og:image` gets the 1280. Everything there is immutable and cached for a year, so a
  replaced photo is a new key, never an overwrite. **Customer review media stays on Supabase**
  (below), and nothing was deleted there: a cart in localStorage and an order line's `image` are
  snapshots, and may still name the old address.
- **A customer can write a review, and that is the shop's only public write besides an order.**
  It is built exactly like the checkout: `anon` has no INSERT on `reviews`, only EXECUTE on
  `submit_review()`. Four things hold the abuse surface shut and none of them is in the browser:
  the order number must match the email on that order (one message for both being wrong, so the
  form is not an oracle for which order numbers exist); the order must actually have contained
  the build; a unique index on `(order_id, product_id)` allows one review per build per order;
  and nothing is visible until somebody publishes it — `anon` is granted only `status =
  'published'` rows, **and only the columns a card is made of**, because RLS picks rows and a
  column grant is the only thing that can keep `submitter_email` and `upload_token` off the API.
- **Media rides on a token, not a login.** `submit_review()` returns an `upload_token`; the
  browser puts files in `review-images/<token>/…` or `review-videos/<token>/…`. The storage
  policy calls `private.review_upload_open()`, which says yes only while that review is still
  pending, was submitted within the hour, and holds fewer than three photos or fewer than one
  video. `attach_review_media()` then ties a file to the review, and refuses a path outside the
  token or an object that is not actually in the bucket. This is `anon`'s only write anywhere in
  storage, and why review media did not move to R2 with the rest: the token, the policy and that
  existence check are all Supabase's. `mediaUrl()` in `shop.ts` builds its addresses on the
  Supabase host and must not go through `src/lib/media.ts`. `src/lib/supabase/upload.ts` is the one place the *browser* talks to Supabase —
  everywhere else `src/lib/shop.ts` reads it on the server — because a 50 MB video should not go
  through the Worker twice.
- **`featured` is what the homepage shows**, and it is separate from `published` on purpose: a
  review can be on the site's record without being one of the ones on the front page. Both gate
  independently.
- A **review** carries a `rating` (1–5, CHECK-enforced) and an optional `product_id`. The card's
  photograph is that build's first image — never an avatar, because what belongs beside "it
  arrived immaculate" is the thing that arrived. `product_id` is ON DELETE SET NULL and `build`
  stays as free text beside it, so a review outlives the build it is about: the embed comes back
  null, the caption still names what it was, and the card lays out without a photograph rather
  than showing a hole. Reviews render on `/` only, which is what `pathsFor()` says and what the
  `reviews_announce` triggers rebuild.
- `src/lib/product-view.ts` derives every string a card shows (`subline`, `cardTag`, `specs`,
  `isSellable`, `cheapestFormat`, `cheapestVariant`, `displayVisual`) from a catalogue row, and
  branches on the product's kind. The design came from a prototype whose products had one price
  and one image; nothing invents data, it all derives.
- `src/lib/supabase/database.types.ts` is generated from the database. The `.select()` argument
  must stay a **single string literal** — supabase-js parses it at the type level and a
  concatenation loses the row shape.
- `getPaymentDetails()` and `getDeliveryOptions()` are kept out of `getSettings()` because the
  root layout calls `getSettings()` on every page and has no business reading a bank account.

### Catalogue rules

**A product has a kind, and the two are priced differently.** A `model` is a scale build priced
by format; a `display` is a frame or desk priced by `product_variants`, one row per size or
finish. `place_order` branches on the kind and refuses a line that sends the wrong one — a cart
calling a desk "boxed" is a bug worth surfacing, not smoothing over.

Models live at `/shop` and `/shop/<slug>`; displays live at `/displays` and `/displays/<slug>`
and never appear in the shop grid or its category chips. `getProducts()` returns models only,
`getDisplays()` returns displays with their variants.

A display shows its photograph when it has one and its `swatch` — a CSS colour or gradient —
when it doesn't, so a finish nobody has shot yet still reads as a material. A display with no
priced variants renders and says it cannot be ordered, which is how every one of them arrives.

**A frame is lit or unlit.** `price_frame_plain` and `price_frame_led` are the two prices, each the
frame alone; a zero means that kind isn't offered, and `sells_framed` still means "a frame can be
added at all". The shopper picks one of three — none, plain, led — and `order_lines.frame_led` records
which, beside `with_frame`. `price_frame`, the single price that came before, is kept in step by the
admin for the storefront still deployed during a changeover and read by `place_order` when a request
arrives in the old `{"framed": true}` shape: that page could only ever have quoted `price_frame`, so
that is what such a line is charged. Anything claiming a frame is LED has to check which kinds are
actually priced — `frameChoices()` — or it will contradict the chooser on the same page.

**A build is an assembly plus an optional frame.** A shopper chooses unassembled or assembled —
stored as `boxed` and `built`, which already meant that; only the labels changed, because renaming
them would rewrite what past orders say they sold — and separately ticks an LED frame, priced on its
own in `price_frame` and added on top. Four combinations from three numbers, and an unassembled kit
can be bought with a frame to put it in later, which the old three-way pick made impossible.

`FORMAT_KEYS` is therefore two long, and typed `SoldFormat[]` — `Exclude<FormatKey, "framed">`.
`"framed"` survives in `FormatKey` only so order lines written before the change can still name what
they sold, which is why `OrderLine.format` keeps it while `Product["prices"]` and the manual-order
draft do not: history has to be able to say "framed", nothing being written now does. `place_order`
refuses it for new lines and tells the shopper to re-add the item, and `priceOf()` returns 0 for it
rather than indexing a price that no longer exists. `order_lines.with_frame` records whether a frame
went with a line.

`products.price_framed`, the old framed TOTAL, is **gone** —
`20260921120000_drop_the_dead_framed_price.sql`. It was left in place by
`20260920120000_frame_as_an_addon.sql` so the deployed shop kept quoting correctly across the
changeover, then sat at 0 on every row written afterwards. Dropping it was expand/contract: both
apps stopped selecting it and shipped first, because `unwrap()` throws on a Supabase error on
purpose, so a select naming a column that is gone is a 500 rather than an empty shop.

Prices are PKR, and each assembly carries its own price — nothing is derived from a base price and
there is no uplift on the assemblies. Cards and sorts use `fromPrice()`, the cheapest assembly
actually on sale, so a build not sold unassembled never advertises an unassembled price.

**A category is not a price bracket.** `PRICE_BANDS` in `src/data.ts` is three fixed brackets in
code — under Rs 10,000, Rs 10,000–25,000, over Rs 25,000 — filtered on `/shop` through `?price=`,
which composes with `?cat=`. They are deliberately not rows: a build is in a bracket because of what
it costs, so nobody files it there and nobody re-files it when the price changes. Both bounds are
inclusive and prices are whole rupees, so the three tile the range exactly — Rs 10,000 reads
"Rs 10,000 – 25,000", never "Under Rs 10,000". `inPriceBand()` excludes anything the card would show
as "Not available", so what you filter by is always the number you then read; it mirrors
`isSellable()` and the two change together. The chips on `/shop` stay a taxonomy and price stays a
dropdown on purpose — giving them the same shape is what makes someone file "Under 10k" as a
category.

**Categories are rows, not an enum — and a build sits in as many as it likes.**
`product_categories` is the junction and the truth: one row per membership, `category` a foreign
key onto `categories(name)` with `ON UPDATE CASCADE ON DELETE RESTRICT` — so renaming a category
moves every build carrying it in the same statement, and deleting one that still holds builds is
refused rather than orphaning them.

`products.category` is still there and still true: a trigger keeps it as the **first** of a
build's categories, ordered the way the chips are, so anything that can only name one — a card, a
breadcrumb — names the one the shop would file it under first. It is also what
`products_category_matches_kind` checks, which is why taking a model's last category away is
refused with a message rather than a constraint error: a build under no chip is not a catalogue
state anybody wants. A display sits in none and keeps NULL.

`ShopView` filters on **membership**, not equality — a build in three categories answers to all
three chips. `categories.slug` is what `?cat=` carries and what `ShopView` filters
on, so a rename never breaks a shared link. Nothing is hardcoded: the chips on `/shop` and in the
hero are whatever `getCategories()` returns, and a shop with no categories shows no chips.
A display's category is **null** — it belongs to no shopper-facing category, and a CHECK enforces
`(kind = 'model') = (category is not null)`.

**Stock is a count, not a switch.** `products.stock` and `product_variants.stock` are integers;
`in_stock` still exists on both but is **GENERATED** as `stock > 0`, so writing it is an error
and the two can never disagree. One count per build: a model's three formats all come off the
same kit and share it, while a display is counted per variant and `products.stock` is the sum,
maintained by a trigger on `product_variants`. Stock can go negative — that is "oversold", and
it is shown rather than clamped.

The count moves when an order is marked **paid**, not when it is placed (a trigger on `orders`;
`private.stock_is_committed()` names the statuses that hold stock, and moving back out of one
returns it). Orders arrive `pending_payment` and settle by bank transfer, so holding stock at
checkout would let an abandoned cart sit on the last unit. The accepted trade is that two
shoppers can order the last one before either pays. `place_order` reads the count and never
writes it, but does refuse a line for more than is on the shelf.

`settings.low_stock_at` is the threshold at which a card starts saying "Only 2 left"; zero turns
it off. The root layout publishes it through `ShopSettingsProvider` so cards on all five pages
read it without every page threading a prop.

Two things gate availability and the UI honours both: `formats` (any of the three can be off —
`ProductDetailView` falls back to the first available rather than trusting its state) and
`inStock` (badge, sold-out label, Add to cart disabled).

A build is only buyable when **both** hold, which is what `isSellable()` means. In stock with
every format switched off is a catalogue mistake, not a product: `place_order` rejects the line
anyway, so nothing offers an Add button or advertises a price for one — otherwise the mistake
surfaces as a dead end at checkout instead of a missing button.

### Delivery and payment

Standard courier is free and always offered. Hand delivery by TEAM HQ appears only when
**Settings → Delivery** in the admin lists towns; clearing them withdraws it. `cityQualifies()`
compares on letters alone ("islamabad.", "Islamabad", "Islamabad Capital Territory" all match)
and **mirrors `private.city_qualifies()` in the database** — if you change one, change both; the
database is what actually decides.

**Two ways to pay: online through Rapid Gateway, or by transfer.** A transfer order is recorded as
pending payment, and the confirmation page shows the accounts plus a `wa.me` link prefilled with the
order number. `canCheckout()` closes the checkout entirely unless a WhatsApp number *and* at least one
account are configured — transfer is always the fallback, so it stays required.

**Online payment is Rapid Gateway's embedded checkout** — their iframe (`rapidpay.js`) on our
confirmation page, so the shopper never leaves brikc.it and bank and wallet details never touch it.
Merchant 1311; Account and Wallet are switched on in their portal, Card and Raast are not, so the
copy says "bank account or mobile wallet" and nothing else.

- `RAPID_ENV` decides it — in `wrangler.jsonc` `vars`, beside `RAPID_MERCHANT_ID`, because dashboard
  variables are replaced on every deploy: `live`, `test` (their sandbox, shared test login) or empty
  (off — checkout offers transfer only). **On `test`, only the emails in `RAPID_TEST_EMAILS` can pay online**, and
  the server enforces it in `/api/orders`, `/api/pay` and the webhook (`mayPayOnline()`): sandbox
  money is play money and its login is published, so anyone else allowed through would get a real
  order marked paid for nothing. The page shows the option only at **`/checkout?pay=test`**
  (`PAY_TEST_KEY`) — that is cosmetic; the list is the lock.
- `/api/orders` places the order with `p_payment_method` and, for an online one, opens a checkout
  session straight away (`src/lib/pay-online.ts`) and returns its client secret. `/api/pay` opens it
  again (try again, or "pay online instead"); it needs the **email** as well as the number —
  `pay_online_start()` checks both, so an order number alone starts nothing.
- **The webhook is the only thing that marks an order paid.** `/api/pay/webhook` checks the HMAC
  (`timestamp.rawBody`, upper-case hex, 5-minute window) and the environment, then calls
  `settle_payment()`, which de-duplicates on `eventId`, matches on BASKET_ID, refuses a wrong amount,
  only moves pending_payment → paid, and notes a second payment for refunding. The iframe's "success"
  is a message from another window, so the page asks `/api/pay/status` (Rapid Gateway, server-side)
  before it says "Payment received" — and that route never writes.
- One BASKET_ID per order (`BRK-1084-1`), reused for every session: a second basket would leave a late
  payment on the first matching nothing.
- `pay_online_start`, `attach_payment_session` and `settle_payment` are granted to **service_role
  only**, so the payment routes use `SUPABASE_SECRET_KEY` through `src/lib/supabase/service.ts`
  (`server-only`). It is the one place this app holds more than the publishable key.
- Paid moves stock, counts the coupon and tells Meta exactly as an owner marking it paid does.
  **`settle_payment` itself sends the `paid` email** (a receipt, and "Paid online" to the owners) and
  sets `payment_method = 'online'` — not a trigger on paid, which could not tell Rapid Gateway's money
  from a transfer an owner marked by hand. It locks the order row first, so two payments reported at
  once can't both see pending_payment. An online order's first email is "Order received", keeping the
  transfer details as a fallback.
- `/api/orders` sends `p_payment_method` only for an online order, so a transfer order is the same
  call it always was — but apply `20261016120000` before switching `RAPID_ENV` on.
- Schema: `20260930120000_rapidgateway_payments.sql` and `20261016120000_pay_online_through_rapid_gateway.sql`
  in the admin repo. Their docs live in the merchant portal, rapidgateway.pk → Documentation.

The placed order reaches `/checkout/confirmation` through `sessionStorage` under
`CONFIRMATION_KEY`, not the URL — an order reference in a shareable link invites enumeration.

**An order sends its own emails, and the database says when.** Five kinds, each at most once per
order, recorded in `order_emails` (admin repo, `20261009120000_orders_send_their_own_emails.sql`):

| Kind | When | What goes |
| --- | --- | --- |
| `placed` | the order's first status event | payment details to the customer, then a new-order alert to the owners |
| `paid` | Rapid Gateway confirming a payment (`settle_payment`), or a manual order entered as already paid | online: a receipt to the customer and a "Paid online" alert to the owners. Entered paid: a receipt to the customer, nothing to the owners, and no `placed` |
| `shipped` | the first move into shipped | the courier and tracking number to the customer, or for hand delivery that TEAM HQ is bringing it; nothing to the owners |
| `review` | the first move into delivered | a request to review each model in the order, and below it a quieter one for a Google review (`BUSINESS.googleReview`) |
| `review_reminder` | two days later, hourly `pg_cron` job | the same, once more, if no review has come in and it is still delivered |

- **Site and manual orders alike.** The trigger is on the first `order_status_events` row, not on
  `orders`: a manual order is three writes from the admin, and both `place_order` and `createOrder`
  write that first `pending_payment` event last, so when it lands the order has its lines.
  `/api/orders` sends nothing itself any more.
- `private.send_order_email()` marks the row, then posts `private.order_email_payload()` — everything
  the emails need, since this app cannot read an order — to **`POST /api/emails`** through pg_net,
  with the same `x-revalidate-secret` and Vault `storefront_url` the revalidation triggers use. Unset,
  nothing is queued, which is what a local stack wants. It swallows its own errors: it runs inside
  `place_order` and every status change, and an email is worth less than either.
- `/api/emails` (`src/lib/order-notifications.ts`) **answers after Brevo has**, so the answer is the
  record — `order_emails.request_id` joins to `net._http_response`, and a 502 there names the email
  that failed and why. The owners' alert carries the payment email's outcome too. The database also
  writes a note on the order, by "Email", when it queues one.
- **The owners' address is Vault's `order_alert_to`** (comma-separated), never this repo, which is
  public. A reply to the alert goes to the customer.
- **A manual order backdated by more than a day gets no payment email** — that is the operator writing
  up an order taken earlier, usually one already paid. The owners still hear about it.
- **A manual order can be entered as already paid.** The admin's form asks Pending or Already paid;
  paid, `createOrder` moves the order into paid before writing its first status event, so stock, the
  coupon and Meta move exactly as when an owner marks one paid. When that first event lands on an
  order already paid, `private.email_new_order()` sends `paid` instead of `placed`, with
  `enteredPaid: true` and an empty `alertTo` — the customer gets a receipt
  (`src/lib/manual-receipt-email.ts`: what they ordered, where it is going, no bank details, and never
  the word "online", since nothing on the site took the money), and the owners get nothing, because
  one of them typed it in. `order-notifications.ts` doesn't send the owners' alert for it even if
  `alertTo` were filled, since that alert says "paid online". The backdating rule holds for the
  receipt too: written up more than a day late, nothing goes, and the order says so in a note. The
  online receipt (`paid-email.ts`) is untouched. Schema: `20261030160000_a_manual_order_can_arrive_paid.sql`
  in the admin. **Ship the storefront first**: a storefront that doesn't read `enteredPaid` would draw
  this receipt as the online one, "Rapid Gateway has confirmed your payment", which it wasn't.
- **Only models are asked about**, because only a model's page has a review form, and only lines on
  the order itself, because `submit_review` checks `order_lines`. The button goes to
  `/shop/<slug>#review`, which opens the form (`ProductReviews.tsx`). Nothing about the customer goes
  in the link: the page address reaches Meta with every page view. Any review on the order, published
  or not, stops the reminder; nothing older than a week is reminded.
- **A courier order cannot be shipped without its tracking.** The database refuses the move into
  `shipped` unless `tracking_courier` and `tracking_number` are both filled, and refuses clearing them
  while the order is shipped (errcode `22023`, naming the order); the admin asks for both before it
  tries. Hand delivery needs neither. Orders shipped before the rule keep whatever they had. The
  payload carries `tracking: { courier, number }` for every kind, and `readOrderEvent()` reads a
  payload without it as empty, so the storefront can ship before the migration. The courier is
  free text, so the email names it and prints the number (`src/lib/shipped-email.ts`) and links to
  nothing: there is no one tracking page that would be right. It promises no arrival date,
  because nothing on the order knows one.
- **At most once.** Nothing retries: a second payment email is worse than a missing one, and the
  confirmation page has already shown the same details.
- **The payment email says what the page says.** `src/lib/payment-email.ts` repeats
  `OrderConfirmation.tsx` sentence for sentence, and both list accounts from `paymentAccounts()`
  in `src/lib/checkout.ts` — change the copy in both, and an account added there reaches both.
  Every email is drawn in `src/lib/email-layout.ts`, HTML built here rather than as Brevo
  templates, because a second copy of the bank details in another dashboard is one nobody would
  update. Everything interpolated goes through `esc()`.
- `BREVO_API_KEY` is a Worker secret and optional; unset, every email reports it was not sent. Keep it
  out of `.env.local` so a test order never emails a real address. The Pushover push
  (`PUSHOVER_APP_TOKEN`, `PUSHOVER_GROUP_KEY`) is built and paused: off until both are set, and
  `/privacy` must name Pushover in the same change that turns it on.
- It sends as `orders@brikc.it`, the address on the domain authenticated with Brevo; Brevo
  refuses any other. Replies reach an owner through Cloudflare Email Routing. The domain side —
  DKIM, DMARC, Brevo's IP blocking, which must stay off — is DEPLOYMENT.md §5b.
- The alert links to `admin.brikc.it/orders/<number>`; the admin's `useOrder()` answers to the
  number as well as the id.
- `/privacy` lists every email a customer gets. Add one and that page changes in the same commit.

Whether it is working, on the database:

```sql
select o.number, e.kind, e.queued_at, r.status_code, r.content
from order_emails e join orders o on o.id = e.order_id
left join net._http_response r on r.id = e.request_id
order by e.queued_at desc limit 20;
```

### Assembly manuals

**`/guides` is the PDF one build at a time; `/booklets` is the written ones.** The names are
confusingly close and the database makes it worse — `guides` and `guide_chapters` are the
*booklets*, prose with chapters belonging to nothing, rendered at `/booklets` and `/booklets/<slug>`.
An assembly manual is three columns on `products`: `manual_url`, `manual_name`, `manual_bytes`.

Three columns, not one, because a download is more than an address. The name is what the file
saves as — nobody wants `8f3c1a92-….pdf` in their downloads folder — and the size is what the
page shows before somebody taps 12 MB on mobile data. A CHECK keeps them whole: all three set or
all three empty, so a row can never claim a manual it hasn't got. A second CHECK requires an
`http`/`https` scheme — not https-only, because the local stack serves storage over
`http://127.0.0.1` and a constraint nobody can satisfy locally is one that gets worked around.

**The `download` attribute does nothing here.** The file is on `media.brikc.it`, a different
origin from the shop, and `download` is ignored cross-origin — left alone the browser opens the
PDF in a tab. So the object itself carries `Content-Disposition: attachment` with the manual's
name, set when it is put in R2 (`manual_name` for the ones moved from Supabase, the uploaded
file's name for new ones). R2 has nothing like Supabase's `?download=`, so renaming a manual
means putting that header again. `downloadUrl()` in `src/lib/download.ts` hands a media-origin
URL back unchanged, and still appends `?download=<name>` to one left on Supabase storage, which
is what makes Supabase answer with the same header.

Uploads go through `src/lib/upload-manual.ts` in the admin, modelled on `uploadVideo` and **not**
on `uploadImage` — the image path decodes and re-encodes to WebP, which is the wrong thing to do
to a document. Its objects are under `product-manuals/` in `brikc-it-media`, as
`application/pdf`.

**Only a model has one.** A display arrives built, so there is nothing to assemble: the admin
only offers the field on a model, `productColumns()` writes it empty for a display, and `/guides`
lists models only. A model with no manual is still listed, saying one is coming — it is in the
shop and somebody owns it, so a page that silently omits it is worse than one that admits the
manual isn't written.

`/guides` is in `productPages()` on both sides of the revalidation map, because it names every
model.

### Coupons

A code is a **percentage off the goods** or **an amount off the goods**, limited by any of a
date window, a redemption cap and a minimum spend. Never off the shipping — standard courier is
free already and hand delivery is money paid to a person.

**There is one implementation of what a code is worth**, and that is the whole design.
`private.coupon_discount(code, subtotal)` decides it; `quote_coupon()` (the preview) and
`place_order()` (the charge) both call it and neither does that arithmetic itself. A coupon is
the first thing in the shop that has to be shown before it is committed, and two implementations
of a discount means the screen quotes one number and the till charges another.

`quote_coupon` takes the **cart, not a total**. A subtotal sent up from the browser is a price
crossing the wire, which is the thing the checkout exists to prevent — so it reprices every line
with `private.price_line()`, the same function `place_order` uses. `price_line` is `place_order`'s
own pricing and validation, lifted out whole in
`20260922165000_one_place_that_prices_a_line.sql`; `src/lib/order-lines.ts` is the matching
single shape a cart line takes on the wire, so `/api/coupon` and `/api/orders` cannot disagree
about what is in the cart.

**The preview is never the last word.** Only the code travels with the order, never the amount,
and `place_order` checks it again — a code that expired, sold out or was switched off while the
form sat open is refused at the button rather than honoured.

`anon` has **no select on `coupons`** and no policy granting one: otherwise every code on the
shop is one query away, and the ones nobody was given are worth more than the ones they were.
"No such code" and "switched off" share one message for the same reason. A shopper reaches a
coupon only through `quote_coupon`, one code at a time.

**A redemption is counted when the order is paid, not when it is placed** — the trade stock
already makes, in the same trigger's shape, because orders settle by bank transfer and an
abandoned cart would otherwise eat one of a fifty-use code. It comes back if the order is
cancelled. Two shoppers can take the last use before either pays, which is the same accepted
trade as the last unit of stock.

`orders.coupon_code` is **text, not a foreign key**: an order records what was sold, so deleting
a coupon must not rewrite it.

A **manual order** is written straight to `orders` by the admin rather than through
`place_order`, so it gets its own door into the same function —
`admin_coupon_discount(code, subtotal)`, gated on `private.is_admin()`. It takes a subtotal
rather than a cart because the operator is trusted with the numbers, and because
`quote_coupon` refuses an out-of-stock line, which a hand-entered order is often for.

### Meta Pixel

**On when `settings.meta_pixel_id` holds an id, and absent otherwise.** `MetaPixel` in the root
layout renders nothing — script and `<noscript>` alike — for an empty or malformed id, so switching
tracking off is clearing a field in the admin. The id is public, it is in every page's HTML anyway,
and `settings_meta_pixel_id_shape` and `PIXEL_ID` both hold it to digits because it is printed into
an inline script.

- Meta's snippet as a `beforeInteractive` inline `<Script>`: Next runs it before hydrating, so `fbq`
  is queueing before any page mounts. The one change to it is `autoConfig` off, set before `init`:
  left on, it reports every button pressed, which `/privacy` doesn't describe.
- **Nothing here sends PageView.** The snippet counts the first page and fbevents.js counts every
  navigation after it by listening to the History API. A PageView per route change would count every
  page twice. A chip on `/shop` changes the URL, so Meta counts it as a page view — Meta's default.
- ViewContent from `useViewContent()` (its own file: `MetaPixel` is a Server Component importing
  `lib/pixel.ts`, and Next refuses to build if that module reaches a React hook), AddToCart from the
  cart's `add()`, InitiateCheckout once per checkout visit.
- **A placed order is AddPaymentInfo, not Purchase.** Most are paid by transfer later and some never
  are, so the browser reports placing one and **Purchase means paid**: the database sends it to Meta's
  Conversions API when an order moves into paid — or straight past it into in_production, shipped or
  delivered, since nothing here is built or shipped before the transfer arrives (`private.tell_meta_paid()`,
  `20260927140000_a_paid_order_tells_meta.sql` in the admin). AddPaymentInfo fires in `CheckoutView`
  the moment `/api/orders` succeeds, not on the confirmation page, which can be reloaded — Meta does not
  deduplicate two browser events even when they share an eventID.
- **What ties a paid order back to its ad** is kept at checkout: `/api/orders` passes the `_fbp` and
  `_fbc` cookies, `cf-connecting-ip` and the user agent to `place_order`, which stores them on the
  order. Nothing is sent to Meta at that point; only if the order is paid.
- The trigger fires **once per order ever** — `orders.meta_reported_at` is the switch, so paid →
  cancelled → paid reports once — for site and hand-typed orders alike, and only with an email or a
  phone to match on. It hashes to Meta's rules in SQL (`private.meta_hash`, `meta_letters`,
  `meta_phone`, which mirrors `normaliseWhatsapp()`), sends `action_source: system_generated`
  because the sale is a transfer the shop confirms, and runs inside its own exception block: **nothing
  in it may stop an order being marked paid.** A sent Purchase cannot be withdrawn.
- The token is in Vault as `meta_capi_token`, never in settings. Unset, nothing is sent. While
  `meta_test_event_code` is also set, Meta shows the events under Test events and doesn't count them.
  Meta's answers land in `net._http_response`; the order gets a note by "Meta" when one is queued.
- A product is named by its **slug** everywhere, browser and server, so the two agree — and a renamed
  build looks like a new product to Meta.
- The values are analytics, not money the shop acts on, so the money invariant isn't in play.
- **`/privacy` describes all of this and must stay true.** Change what is collected or who gets it and
  that page changes in the same commit. It is linked from the footer on every page because Meta's
  Business Tools Terms ask for a notice wherever the pixel runs.
- In Events Manager, "Automatic events" and "Automatic website matching" (automatic advanced
  matching) are both switched off; either would send Meta things `/privacy` doesn't say.
- **Migrations ship first.** `getSettings()` selects `meta_pixel_id` in the root layout, and `place_order`
  takes the four new parameters with defaults so the storefront deployed before them keeps working.

### Rendering and revalidation

| Route | Mode | Why |
| --- | --- | --- |
| `/`, `/shop/[slug]`, `/booklets/[id]` | prerendered, `revalidate = 3600` | static HTML, rebuilt on demand — and at worst an hour behind anyway; an unknown `/shop/<slug>` is a 404 |
| `/shop` | dynamic | awaits `searchParams` so `useSearchParams()` in `ShopView` resolves server-side and the grid ships as real HTML for any `?cat=`; also why a category change needs no revalidation here |
| `/best-sellers`, `/displays`, `/displays/[slug]`, `/booklets`, `/guides` | prerendered, `revalidate = 3600` | all read the database; a content or catalogue save rebuilds them |
| `/contact`, `/how-it-works`, `/terms`, `/refund-policy`, `/shipping-policy` | prerendered, `revalidate = 86400` | read only settings, and a settings save sweeps every page |
| `/frames` | redirect | `redirect("/displays")`, so old links don't 404 |
| `/blessed-friday` | redirect | to `/shop`, in `next.config.ts` so the query string (an ad's `fbclid`) is kept; the sale ended 30 Nov 2026 |
| `/sitemap.xml` | prerendered, `revalidate = 3600` | names every build and booklet; a product or guide change rebuilds it |
| `/robots.txt` | static | — |
| `/checkout`, `/checkout/confirmation` | `force-dynamic` | a stale copy could quote an old total or an old bank account |
| `/api/revalidate`, `/api/revalidate/changed` | `force-dynamic` | — |

**Every prerendered page carries a `revalidate`, and that is a floor, not the mechanism.** A
save still rebuilds a page in about a second through the endpoints below; the floor exists because
without one those calls were the *only* thing that could ever change a page. One wrong
`REVALIDATE_SECRET` and the shop served deploy-time prices indefinitely — and kept taking orders,
because `/checkout` is dynamic and quoted the real ones, so the page and the till disagreed.

**An hour, not a minute — the floor costs Durable Object time.** A stale page that is visited is
rebuilt through OpenNext's `DOQueueHandler`, which stays awake for the length of the rebuild (up to
its 10 s timeout). The free plan allows 13,000 GB-s a day — about 28 hours of one 128 MB object,
the "101,562,500,000 duration" in Cloudflare's email. At sixty seconds, 33 pages rebuilt by
crawlers and shoppers across OpenNext's default ten queue objects went through that in October
2026, and Cloudflare blocked the timed rebuilds until midnight UTC (pages kept serving their last
copy). So: an hour for catalogue pages, a day for settings-only ones, and
`MAX_REVALIDATE_CONCURRENCY = "1"` in `wrangler.jsonc` `vars`, which puts the queue in a single
object that cannot be awake more than 24 hours a day. Don't lower the floor or raise that number
without a paid Workers plan. Saves are unaffected: `revalidatePath` marks pages through the D1 tag
cache and the next visit rebuilds them directly, never through the queue.

**Two endpoints, and they are not interchangeable.**

- `POST /api/revalidate` takes `{ paths }` and rebuilds exactly those. The right shape for a caller
  that knows the site — the admin, or a person with curl. It caps one request at `MAX_PATHS` (50)
  and drops the rest **without saying so**, so the admin batches anything longer;
  `STOREFRONT_PATH_LIMIT` there mirrors this number and the two move together.
- `POST /api/revalidate/changed` takes `{ table, op, kind, slug, oldSlug }` — *what changed*, not
  what to rebuild — and works the pages out itself in `src/lib/revalidate-paths.ts`. This is what
  Postgres calls.

Both **fail closed**: a missing `REVALIDATE_SECRET` returns 503 rather than leaving them open.

**The database announces its own writes.** Triggers on `products`, `product_variants`, `categories`,
`settings`, `faqs`, `guides` and `guide_chapters` call `/api/revalidate/changed` through `pg_net`
(`20260920190000_the_database_tells_the_storefront.sql` in the admin repo). That closes the hole the
admin could never close: it only ever fired for writes *it* made, so marking an order paid, a
variant rolling up into its parent, a category rename cascading, or anyone editing a row in the SQL
editor all changed the shop and rebuilt nothing. The admin keeps its own call — it is synchronous
and lands immediately, which is what an operator expects after pressing save. This is the net under
it, and the floor above is the net under that.

The route map is therefore the storefront's, not the caller's — which is the point. Anything whose
real effect is wider than the row it wrote still has to reach the wider set, but that judgement now
lives in one file next to the routes instead of in whichever caller happened to write the row: a
display's page is `/displays/<slug>` and never `/shop/<slug>`; a rename rebuilds both slugs; a
settings change sweeps everything. Paths come from the **live** `products.slug`, never from
`order_lines.slug`, which is a snapshot of what was sold and names a dead URL after a rename.

Whether any of it is working is one query, on the database:

```sql
select status_code, content, created from net._http_response order by created desc limit 20;
```

A 401 there means the secret does not match the storefront's. Vault holds `storefront_url` and
`revalidate_secret`; unset, the triggers stay silent, which is what a local stack wants.

On Cloudflare that path needs all three overrides in `open-next.config.ts` — R2 incremental
cache, D1 tag cache, Durable Object queue. Drop any one and the shop still serves but stops
updating. The D1 `revalidations` table is **not created by the adapter**, which also swallows the
error, so a missing table means the admin reports a successful save and nothing changes; see
`d1/tag-cache-schema.sql` and DEPLOYMENT.md §2.

**R2, not KV, for the ISR cache** — bucket `brikc-it-cache`, binding `NEXT_INC_CACHE_R2_BUCKET`.
It was KV until October 2026, chosen because R2 needs a payment method on file. KV's free plan
allows 1,000 writes a day, and the cache ran through them: each regeneration is a write, each
deploy seeds about 136 entries, and a page checked every few seconds regenerates about once a
minute. Over the limit, pages stopped updating, deploys failed at the seeding step and Cloudflare
emailed the owner each time. R2's free tier is a million writes and ten million reads a month,
strongly consistent, and nothing is charged inside it — a card is now on the account for that
reason. Don't move it back to KV.

### SEO

**The brand is "BrikcIt"** in every title, preview and piece of structured data — Google kept
"correcting" brikc to an unrelated app. "Brikc It" and "brikc.it" are its `alternateName`s.
Visible copy still says brikc.it where it always did; only metadata was changed.

**The models are LEGO sets, imported, and the pages never say so.** LEGO has no presence in
Pakistan, so the owner's rule is firm: "LEGO" appears **only in metadata** — `<title>`, meta
description, Open Graph and Twitter tags, JSON-LD — and never in a heading, subline, body text,
button, label or `alt`. The one visible exception is the trademark notice in the footer, which
must stay. **Never "genuine", "original", "authentic", "official" or "authorised"**, metadata
included. A **display** is the shop's own frame or desk and is never called LEGO anywhere; a
**bundle** isn't either, because it can hold a display beside a set. **A model whose own
description disclaims LEGO** ("brick-compatible", "not made or endorsed by the LEGO Group") is not
called LEGO either — `isLegoSet()` in `seo.ts` gives it a "brick-built model" title and no brand,
because metadata that contradicts the page under it is a false brand claim and markup Google treats
as misleading. Fix the description in the admin and the metadata follows. The Terms and the footer
say only that LEGO is the LEGO Group's trademark and the shop isn't affiliated with or endorsed by
it — true of every model, and silent on which are LEGO-made, as the pages are.

- `src/lib/seo.ts` holds the brand strings, `pageMetadata()` and the descriptions derived from a
  row. Metadata merges **shallowly**, so a page that sets `openGraph` replaces the layout's whole
  object — every indexable page takes the full set (title, description, canonical, OG, Twitter)
  from `pageMetadata()` rather than relying on inheritance. The root layout has `metadataBase`, the
  `"%s | BrikcIt"` template and a default preview (`/brand/hero.jpg`), and **no canonical**: one there
  would be inherited by any page that forgot its own and tell Google it is the homepage.
- Canonical is the page's own path. `/shop?cat=` and `?price=` canonicalise to `/shop` — the same
  grid filtered in the browser, with no copy of their own. A display reached at `/shop/<slug>`
  canonicalises to `/displays/<slug>`.
- Every claim in a description comes from the row through the same helpers the cards use: a price
  only when `isSellable()`, the assemblies only those switched on, pieces only when recorded.
- `src/app/sitemap.ts` lists the pages and every build and booklet, read through
  `getSitemapProducts()` in `shop.ts`; `/displays` only while there are displays, as in the nav.
  It is in `revalidate-paths.ts`, so a new build appears without waiting for the hour.
  `src/app/robots.ts` disallows `/checkout` and `/api/` and names the sitemap; Cloudflare puts its
  managed block in front of it.
- JSON-LD is built in `src/lib/structured-data.ts` and printed by `src/components/JsonLd.tsx`, which
  escapes `<` so admin text cannot close the tag. The homepage carries Organization and WebSite
  (WebSite's `name` is what Google shows as the site name). Product pages carry Product and
  BreadcrumbList: a model's brand is LEGO (when `isLegoSet()`), a display's is BrikcIt, a bundle
  names none. One `Offer` per sold assembly or variant, never an `AggregateOffer` (merchant listings
  need a concrete price); a display's variant is in stock only when the display and the variant both
  are, as its page decides. No price, no offer; and a Product with neither an offer nor a rating is
  not printed at all — Google counts that as an error — so the breadcrumb goes out alone. `aggregateRating` is the published reviews the page itself lists, and only when there
  are some. No SKU: there is no set number in the data, and none is invented.

### Conventions

- Unmatched URLs get `src/app/not-found.tsx` with a **404** — a short message and links to the
  shop and the best sellers. It reads nothing: that page is built once at deploy and no
  revalidation reaches it, so anything catalogue-dependent on it would go stale. There used to be a
  `[...notfound]` route that drew `Home` with a 200, which made every mistyped address and
  `/sitemap.xml` itself a copy of the homepage to Google; don't bring it back. `not-found.tsx`
  **must not import `Home`** — Next serialises the not-found boundary into every route's payload,
  so that shipped the whole homepage with every page.
- Plain `<img>` everywhere, not `next/image`, deliberately.
- Cart lives in `CartProvider` (`src/cart.tsx`), persisted to localStorage under `brikc.cart.v2`.
  A line carries either a `format` (model) or a `variantId` (display); the key was
  bumped because a cart saved under the old shape would crash the drawer.
  It starts empty and fills in after mount — reading storage during render is a hydration mismatch.
  `money()` is NOT here — it lives in `src/lib/money.ts`, because this file is a client
  component and Server Components format prices too.
- Fire independent Supabase reads with `Promise.all`, as the pages already do. Note the comment on
  `Promises` in `src/app/page.tsx`: a component named `Promise` would shadow the global.
- Commit subjects in this repo are plain sentences describing the behaviour change
  ("Pick province and city instead of typing them"), not Conventional Commits.

### Design system

Light and Material-leaning, ported from a Figma Make prototype (`../BrikcIt`, Vite, read-only
reference). Tailwind v4 with no config file; everything lives in `src/app/globals.css`.

- Colour comes from CSS variables — `--background`, `--surface`, `--surface-2`, `--foreground`,
  `--muted`, `--border`, `--primary` (`#d31f2e`), `--primary-2` (`#f0384a`) and `--primary-deep`
  (`#b81022`). All three sit at the logo's hue, ~354°. White text clears AA on
  `--primary` and `--primary-deep` but not on `--primary-2`, so a gradient with text
  on it runs between the first two and `--primary-2` stays decorative. Reach for a
  token, not a hex. The exceptions are deliberate literals: the page's chrome (`#0b0b0d`) and
  the brand gradients. The header, the footer and the Best Sellers band are all that one black,
  so the page opens and closes on the same colour; `#121114` is the band's second stop. The
  header, the footer and the Best Sellers band also share the band's drifting wine sweep,
  `.band-gradient` in `globals.css` with `.animated-gradient`, and its red glows (blurred
  circles in the band, flattened to two radial gradients in `ChromeBackdrop` in `Layout.tsx`,
  which the header and footer both draw).
- The chrome being dark is what makes the lockup legible: its wordmark is a pale metal, and on
  the light header it measured 2.03:1. The Cart button is `--primary`, the only red control in
  the header, and its count badge inverts to white because red on red is not a badge.
- Depth is the three-step `--shadow-1/2/3` scale, not borders. `.mat-btn` goes on anything
  clickable for the press feedback.
- `.font-display` is Roboto Slab and needs an explicit `style={{ fontWeight: 700 | 800 }}`;
  body copy is Roboto.
- `src/components/ui.tsx` is the shared vocabulary: `Reveal`, `SectionHead`, `ExploreMore`,
  `AddButton`, `ProductCard`, `ComingSoon` (what a section shows when it is empty). Build pages from these rather than restyling one-offs.
- `.reveal` starts at **opacity 0** and only becomes visible when `<Reveal>` adds `.is-visible`,
  so anything using that class must be inside a `Reveal` or it never appears.
- Quick-add on a grid card confirms inline and does *not* open the cart drawer
  (`add(..., { open: false })`); the product page's deliberate add does open it.
- **The brand assets are generated, not hand-edited.** `Logos/` holds the two lockups as
  supplied; `scripts/brand-assets.py` cuts `public/brand/logo.webp` (horizontal, the header),
  `logo-stacked.webp` (vertical, the footer), `icon.png`, and `logo-email.png` — the payment
  email's header, PNG because Outlook on Windows can't show WebP — from them. One file per lockup, not a
  light/dark pair — both are drawn in metal on nothing. Re-run it when the logos change; read its
  docstring first, because the horizontal lockup is a brick in a display frame and keying the
  white out from the corners cannot reach the inside of that frame or the bowl of the "b". Left
  opaque they are invisible on a white page and a lit slab on a dark one, which is how the header
  shipped with a white box in it.

### Copy must be true

The prototype this design came from was a mock, and its copy was mock copy — UK shipping
thresholds, "2,400+ sold", a companion app, a downloadable PDF, a newsletter and a search box
that went nowhere. None of it survived, and none of it should come back.

A claim on this site has to be sourced: from Supabase (lead times, Instagram handle, reviews,
FAQ), or from something the shop genuinely does (free courier anywhere in Pakistan, framed
builds in reinforced crates). If a control has no handler, delete the control rather than ship
it dead. There is no seed file, deliberately: one existed with an invented catalogue in it, and
although it only ran locally it kept surfacing as real products on a shop that has none.
A reset gives the schema, the settings singleton and the category rows — nothing else.

Admin-editable content must not be stranded by a redesign — the FAQ lives on `/booklets`
for that reason, and **reviews** are back on the homepage under "Built to be shown off" after a
spell with an admin screen and nowhere to render. One thing is still stranded and wants a
decision: a **category's blurb and cover image** are editable but the storefront only renders the
category name.

### Environment

`.env.local` (copy `.env.example`); in production these are split across two different places in
the Cloudflare dashboard — see DEPLOYMENT.md §5.

- `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` — **build-time**; inlined by
  `next build` and needed for prerendering. Read-only under RLS; no secret key is used here.
- `REVALIDATE_SECRET` — runtime secret, must match the admin's exactly.

### Running the whole thing locally

The schema and the migrations live in the admin repo (`../Brikc-It-Admin`) — this
app only ever reads. To bring up a local backend:

```bash
cd "../Brikc-It-Admin" && supabase start   # applies every migration
supabase status                            # prints the URL and publishable key for .env.local
```

The local stack is on **544xx, not the Supabase default 543xx** — another project on this machine
holds that range, and `supabase/config.toml` there was remapped so both can run at once. API
`54421`, Postgres `54422`, Studio `54423`.

Both apps read the same stack with the same publishable key, and both want port 3000, so run the
admin on another: `npm run dev -- -p 3001`. Their `REVALIDATE_SECRET` values must be identical or
every revalidation 401s.

The admin needs a Supabase Auth user that is also enrolled in `public.admins` — RLS gates on that
table, so an account that isn't enrolled signs in and legitimately sees nothing. `admins` has only
a SELECT policy, so the first one is created with SQL; DEPLOYMENT.md in the admin has the snippet.

Two things that bite:

- `psql` may not be on PATH. Go through the container:
  `docker exec supabase_db_BrickIt_Admin psql -U postgres -d postgres -c '…'`
- Checkout is closed until **Settings → Payments** has a WhatsApp number and at least one account.
  `canCheckout()` is doing its job — nothing invents a bank account, so a fresh database shows
  "ordering online is off right now" until someone fills them in.
