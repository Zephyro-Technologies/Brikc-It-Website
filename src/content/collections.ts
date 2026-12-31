import type { FaqItem, Product } from "../data"

/**
 * Landing pages for what people in Pakistan actually type into Google: "f1 car
 * model", "speed champions", "f1 car model for wall", "supercar model". Each is
 * a filtered view of the catalogue with words of its own, which is what the
 * shop's ?cat= links can't be (they canonicalise to /shop; see shop/page.tsx).
 *
 * Every figure in the copy (how many, from what price, how long to dispatch)
 * is worked out from the live catalogue and settings when the page is built,
 * so the text can't drift from the grid under it. The fixed facts (sizes,
 * piece counts, what a frame is) are the ones the product pages state.
 *
 * None of this says the builds are made by LEGO. They are brick-built models
 * from independent makers, and the product pages say so; the FAQ answers the
 * question for the people who search for them that way.
 */

export type CollectionStats = {
  /** Builds on the page, sold out included. */
  count: number
  /** The lowest price of anything that can be bought now, in PKR. 0 if none. */
  from: number
  /** The cheapest LED frame on any build here, in PKR. 0 if none is offered. */
  ledFrom: number
  /** "5-7 days", or "" when the setting is empty. */
  dispatch: string
  /** The same for anything ordered with a frame. */
  dispatchFramed: string
}

export type Collection = {
  path: string
  /** What goes before " | BrikcIt" in the tab and in Google. */
  title: string
  description: string
  /** The page's one h1 and the breadcrumb's last step. */
  heading: string
  /** One line under the heading. */
  lede: (s: CollectionStats) => string
  matches: (p: Product) => boolean
  /** Shown first, before the rest in their usual order. */
  leadWith?: (p: Product) => boolean
  /** The words under the grid: a few short paragraphs, each with a heading. */
  body: (s: CollectionStats) => { heading: string; text: string }[]
  faqs: (s: CollectionStats) => FaqItem[]
}

const isF1 = (p: Product) => p.categories.includes("F1")
const isMinifigScale = (p: Product) => /minifig/i.test(p.scale) || p.categories.includes("Speed Champions")
const isLargeScale = (p: Product) => /^1:8\b/.test(p.scale.trim())

const rupees = (n: number) => `Rs ${n.toLocaleString("en-PK")}`
const from = (s: CollectionStats) => (s.from ? ` from ${rupees(s.from)}` : "")

const MADE_BY_LEGO: FaqItem = {
  q: "Are these made by LEGO?",
  a: "No. They are brick-built models from independent makers, and they are not made, sponsored or endorsed by the LEGO Group. The bricks build and feel the way you would expect, and each one comes with a step-by-step guide.",
}

const delivery = (s: CollectionStats): FaqItem => ({
  q: "How long does delivery take?",
  a: `Delivery is free anywhere in Pakistan.${
    s.dispatch ? ` We dispatch within ${s.dispatch} of confirming your payment` : ""
  }${s.dispatchFramed ? `, or ${s.dispatchFramed} for anything with a display frame, because the frame is fitted by hand` : ""}${
    s.dispatch ? "." : ""
  } Couriers usually take 2 to 4 working days after that in major cities.`,
})

const payment: FaqItem = {
  q: "How do I pay?",
  a: "Online from your bank account or mobile wallet through Rapid Gateway, or by bank transfer. We start on your order once the payment is confirmed.",
}

export const COLLECTIONS = {
  f1: {
    path: "/f1-car-models",
    title: "F1 Car Models in Pakistan, Price and Sizes",
    description:
      "Brick-built F1 car models in Pakistan: big 1:8 cars and Speed Champions minis, unassembled or assembled for you, with an optional LED display frame. Free delivery.",
    heading: "F1 car models",
    lede: (s) =>
      `${s.count} Formula 1 builds${from(s)}, big and small, in the box to build yourself or built for you, with free delivery across Pakistan.`,
    matches: isF1,
    leadWith: isLargeScale,
    body: (s) => [
      {
        heading: "Two sizes, one grid",
        text: "The big ones are 1:8 scale: 61 to 65 cm long and 1,300 to 1,650 pieces, with working steering and, depending on the car, an engine whose pistons move as the wheels turn, working suspension or an opening DRS wing. They take a weekend or two to build and fill a shelf on their own. The Speed Champions cars are the other end: about 20 cm long and a few hundred pieces, an evening's build, sized for a desk or to line up as a whole grid.",
      },
      {
        heading: "Build it, or have it built",
        text: `Every car comes unassembled, with numbered bags and a guide, or assembled by us and checked piece by piece before it ships. Either way you can add a display frame, plain or lit with LED${
          s.ledFrom ? ` (from ${rupees(s.ledFrom)} on top)` : ""
        }, so it goes straight on the wall.`,
      },
      {
        heading: "Which one should I get?",
        text: "For a centrepiece, or a gift that gets noticed, pick a 1:8 car in your team's colours. For a first build, a younger fan or a smaller budget, start with a Speed Champions car, and add the rest of the grid later.",
      },
    ],
    faqs: (s) => [
      {
        q: "What is the price of an F1 car model in Pakistan?",
        a: `On this page they start${from(s) || " at the price shown on each car"}. Speed Champions cars are the most affordable; the 1:8 cars cost more because they are several times the size and piece count. Assembled costs a little more than unassembled, and a frame is extra.`,
      },
      MADE_BY_LEGO,
      {
        q: "How big is a 1:8 F1 model?",
        a: "Between 61 and 65 cm long, depending on the car, and about 24 cm wide and 14 cm tall. Each product page lists its exact size, piece count and build time.",
      },
      delivery(s),
      payment,
    ],
  },

  speedChampions: {
    path: "/speed-champions",
    title: "Speed Champions F1 Cars in Pakistan",
    description:
      "Speed Champions-size F1 cars in Pakistan: Ferrari, Red Bull, McLaren, Mercedes and the rest of the 2024 grid, about 20 cm long. Boxed, built or framed. Free delivery.",
    heading: "Speed Champions F1 cars",
    lede: (s) =>
      `The 2024 Formula 1 grid at Speed Champions size: ${s.count} cars and sets${from(s)}, each about 20 cm long, with free delivery across Pakistan.`,
    matches: (p) => isF1(p) && isMinifigScale(p),
    body: (s) => [
      {
        heading: "The whole grid, one car at a time",
        text: "Each car is a few hundred pieces and about 20 cm long, in its 2024 livery with full sponsor detail. That makes them an easy evening's build, a gift that doesn't need a big box, and the right size to line up on a shelf or a desk as a full grid.",
      },
      {
        heading: "Boxed, built or framed",
        text: `Take one unassembled with its guide, or let us build it and check every piece. Add a display frame to keep the dust off${
          s.ledFrom ? `, or a lit LED frame from ${rupees(s.ledFrom)} on top` : ""
        }.`,
      },
    ],
    faqs: (s) => [
      {
        q: "How much does a Speed Champions F1 car cost in Pakistan?",
        a: `They start${from(s) || " at the price shown on each car"}, unassembled. Assembled is a little more, and a frame is extra.`,
      },
      MADE_BY_LEGO,
      {
        q: "Are they hard to build?",
        a: "No. A few hundred pieces with a numbered, step-by-step guide: most people finish one in an evening. If you'd rather not build it, order it assembled.",
      },
      delivery(s),
    ],
  },

  wall: {
    path: "/f1-wall-display",
    title: "F1 Car Models for the Wall, LED Display Frames",
    description:
      "F1 car models in LED-lit display frames, built and ready to hang, delivered free across Pakistan. 1:8 cars and Speed Champions, framed plain or lit.",
    heading: "F1 cars for your wall",
    lede: (s) =>
      `Any F1 car here, built by us and mounted in a display frame${
        s.ledFrom ? `, lit with LED from ${rupees(s.ledFrom)} on top of the car` : ""
      }. Ready to hang, with free delivery across Pakistan.`,
    matches: (p) => isF1(p) && p.frame.offered,
    leadWith: isLargeScale,
    body: (s) => [
      {
        heading: "Built, framed, ready to hang",
        text: `Choose a car, choose the frame on its page, and we build the model, fit it in the frame and check it before it ships. The LED frame is backlit and wired, so you plug it in and hang it.${
          s.dispatchFramed ? ` Framed orders are dispatched within ${s.dispatchFramed}, because each frame is fitted by hand.` : ""
        }`,
      },
      {
        heading: "Big statement or a row of minis",
        text: "A 1:8 car, more than 60 cm long, makes one big centrepiece for a room or an office. The Speed Champions cars come in smaller frames, so several of them can hang in a row as your own grid.",
      },
      {
        heading: "A gift that goes straight up",
        text: "A framed car is the version that doesn't need building or a shelf to stand on, which is why it is the one most people pick as a present.",
      },
    ],
    faqs: (s) => [
      {
        q: "How much is a framed F1 car?",
        a: `The car's price plus the frame. Each product page shows both and adds them up as you choose.${
          s.ledFrom ? ` LED frames start at ${rupees(s.ledFrom)}.` : ""
        }`,
      },
      {
        q: "Can I frame an unassembled kit?",
        a: "Yes. The frame comes on its own, so you can build the car yourself and put it in the frame when you're done.",
      },
      MADE_BY_LEGO,
      delivery(s),
    ],
  },

  supercars: {
    path: "/supercars",
    title: "Supercar Models in Pakistan, 1:8 to 1:14",
    description:
      "Brick-built supercar models in Pakistan: McLaren P1, Porsche 911 RSR, Shelby Cobra and more. Unassembled or built for you, with free delivery.",
    heading: "Supercar models",
    lede: (s) =>
      `Road and track icons as large-scale brick-built models: ${s.count} builds${from(s)}, with free delivery across Pakistan.`,
    matches: (p) => p.categories.includes("Super Cars"),
    body: () => [
      {
        heading: "Big, detailed, and built to be handled",
        text: "These are the large-scale builds: opening doors, engines with moving pistons, gearboxes and working steering, depending on the car. The McLaren P1 at 1:8 is the biggest build in the shop, close to 3,900 pieces and about 59 cm long.",
      },
      {
        heading: "Build it, or have it built",
        text: "Take one in the box with its guide if you want a long project, or order it assembled and we build it, test every moving part and ship it ready to display.",
      },
    ],
    faqs: (s) => [
      {
        q: "What sizes are the supercar models?",
        a: "Between 1:8 and 1:14 scale, depending on the car. Each product page lists its exact length, piece count and build time.",
      },
      MADE_BY_LEGO,
      delivery(s),
      payment,
    ],
  },
} satisfies Record<string, Collection>

export const COLLECTION_LIST: Collection[] = Object.values(COLLECTIONS)

/** For the footer and the homepage: where each landing page is and what to call it. */
export const COLLECTION_LINKS = [
  { label: "F1 car models", to: COLLECTIONS.f1.path },
  { label: "Speed Champions", to: COLLECTIONS.speedChampions.path },
  { label: "F1 cars for the wall", to: COLLECTIONS.wall.path },
  { label: "Supercars", to: COLLECTIONS.supercars.path },
]
