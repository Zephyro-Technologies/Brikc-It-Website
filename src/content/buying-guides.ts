import type { FaqItem } from "../data"

/**
 * Buying guides: articles that answer the questions people in Pakistan type
 * into Google before they buy ("best F1 gift", "which F1 model should I buy",
 * "how big is a 1:8 model"). They are written pages, not filtered grids — the
 * landing pages in collections.ts do that job.
 *
 * Every price in the text comes from the live catalogue when the page is built
 * (see GuideFacts), so a price change in the admin can't leave a guide quoting
 * the old one. Sizes and piece counts are the ones the product pages state.
 * The product cards under each section are the live cards, sold-out state and
 * all.
 *
 * As everywhere else: never say the builds are made by LEGO.
 */

export type GuideFacts = {
  /** "Rs 3,500": the lowest price among these builds that can be bought now, or "" if none can. */
  from: (slugs: string[]) => string
  /** "Rs 19,000 to Rs 28,000" across the buyable ones, or one price, or "". */
  range: (slugs: string[]) => string
  /** "5-7 days", or "". */
  dispatch: string
  /** The same for anything ordered with a frame. */
  dispatchFramed: string
}

export type GuideSection = {
  heading: string
  paragraphs: string[]
  /** Builds to show under the text, by slug, as product cards. */
  picks?: string[]
}

export type BuyingGuide = {
  slug: string
  /** What goes before " | BrikcIt" in the tab and in Google. */
  title: string
  description: string
  /** The page's one h1. */
  heading: string
  /** The short answer, straight under the heading. */
  lede: (f: GuideFacts) => string
  sections: (f: GuideFacts) => GuideSection[]
  faqs: (f: GuideFacts) => FaqItem[]
}

/** The catalogue, grouped the way the guides talk about it. */
const F1_LARGE = ["f1ferrari", "f1redbull", "f1mclaren", "f1mercedes"]
const F1_MINI = [
  "ferrari-sf24-speed-champions",
  "red-bull-rb20-speed-champions",
  "mclaren-mcl38-speed-champions",
  "mercedes-w15-speed-champions",
  "aston-martin-amr24-speed-champions",
  "alpine-a524-speed-champions",
  "williams-fw46-speed-champions",
  "haas-vf24-speed-champions",
  "vcarb-01-speed-champions",
  "kick-sauber-c44-speed-champions",
]

const or = (s: string, fallback: string) => s || fallback
const fromText = (s: string) => (s ? ` from ${s}` : "")

const NOT_LEGO: FaqItem = {
  q: "Are these made by LEGO?",
  a: "No. They are brick-built models from independent makers, and they are not made, sponsored or endorsed by the LEGO Group. The bricks build and feel the way you would expect, and each one comes with a step-by-step guide.",
}

const delivery = (f: GuideFacts): FaqItem => ({
  q: "How long does delivery take?",
  a: `Delivery is free anywhere in Pakistan.${f.dispatch ? ` We dispatch within ${f.dispatch} of confirming your payment` : ""}${
    f.dispatchFramed ? `, or ${f.dispatchFramed} with a display frame, because the frame is fitted by hand` : ""
  }${f.dispatch ? "." : ""} Couriers usually take 2 to 4 working days after that in major cities.`,
})

export const BUYING_GUIDES: BuyingGuide[] = [
  {
    slug: "best-f1-gifts-pakistan",
    title: "Best F1 Gifts in Pakistan, by Budget",
    description:
      "F1 gift ideas for every budget in Pakistan: Speed Champions cars, big 1:8 models and framed cars for the wall. Real prices, sizes and free delivery.",
    heading: "The best F1 gifts in Pakistan, by budget",
    lede: (f) =>
      `For a small gift, a Speed Champions car${fromText(f.from(F1_MINI))}. For one that gets talked about, a 1:8 car more than 60 cm long${fromText(
        f.from(F1_LARGE),
      )}. For someone who won't build it, the same car assembled and framed for the wall. Here is how to choose.`,
    sections: (f) => [
      {
        heading: "A smaller budget: a Speed Champions car",
        paragraphs: [
          `The 2024 grid at desk size: each car is about 20 cm long and a few hundred pieces, in its team's full livery. They start${or(
            fromText(f.from(F1_MINI)),
            " at the price on each card",
          )} unassembled, and assembled costs a little more.`,
          "Pick the team they support. If you don't know, Ferrari and Red Bull are the safe choices. An evening's build, so it works for a first-time builder or a child old enough for small parts.",
        ],
        picks: ["ferrari-sf24-speed-champions", "mclaren-mcl38-speed-champions", "red-bull-rb20-speed-champions", "mercedes-w15-speed-champions"],
      },
      {
        heading: `${or(f.range(F1_LARGE), "The big one")}: a 1:8 F1 car`,
        paragraphs: [
          "This is the gift that gets a reaction when the box is opened. A 1:8 car is 61 to 65 cm long and 1,300 to 1,650 pieces, with working steering and, depending on the car, an engine with moving pistons, a gearbox or an opening DRS wing.",
          "Unassembled, it is a weekend or two of building, which for the right person is half the present. If they'd rather just have the car, order it assembled: we build it, test the moving parts and send it ready to display.",
        ],
        picks: ["f1ferrari", "f1redbull", "f1mclaren", "f1mercedes"],
      },
      {
        heading: "For the wall: a framed car",
        paragraphs: [
          `Any 1:8 or Speed Champions car can come mounted in a display frame, built and ready to hang. The big frames have LED lighting built in, so you plug it in and hang it.${
            f.dispatchFramed ? ` Allow ${f.dispatchFramed} before dispatch, because each frame is fitted by hand.` : ""
          }`,
          "This is the one to pick for someone who won't build it, for an office, or for a gift that has to look finished the moment it's unwrapped.",
        ],
      },
      {
        heading: "For a real fan: start a grid",
        paragraphs: [
          "Speed Champions cars look best in a row. Give two or three now, their team and its rivals, and the rest of the grid becomes the easy answer to every birthday after.",
        ],
        picks: ["aston-martin-amr24-speed-champions", "williams-fw46-speed-champions", "alpine-a524-speed-champions", "haas-vf24-speed-champions"],
      },
      {
        heading: "Not into F1?",
        paragraphs: [
          "For a car lover more than a race fan, the McLaren P1 hypercar is the biggest build in the shop: close to 3,900 pieces, with doors that open and a V8 whose pistons move.",
        ],
        picks: ["mclaren-p1"],
      },
    ],
    faqs: (f) => [
      {
        q: "What is a good F1 gift for a child?",
        a: "A Speed Champions car: a few hundred pieces, an evening's build, and the right size for a desk or a shelf. The small parts make them better for older children than toddlers.",
      },
      {
        q: "Can you send it straight to the person as a gift?",
        a: "Yes. Enter their name, address and phone number as the delivery details at checkout, and we deliver to them directly.",
      },
      {
        q: "Assembled or unassembled for a gift?",
        a: "Unassembled if they enjoy building; the build is part of the gift. Assembled if they just want the car on the shelf, or if it's for an office or a display.",
      },
      NOT_LEGO,
      delivery(f),
    ],
  },

  {
    slug: "which-f1-model-to-buy",
    title: "Which F1 Car Model Should I Buy? Sizes, Prices and Teams",
    description:
      "How to choose an F1 car model: 1:8 or Speed Champions, which team's car, assembled or unassembled, and whether to add a frame. Prices in PKR.",
    heading: "Which F1 car model should I buy?",
    lede: (f) =>
      `Three choices decide it: the size (a big 1:8 car${fromText(f.from(F1_LARGE))}, or a Speed Champions car${fromText(
        f.from(F1_MINI),
      )}), the team, and whether you build it yourself or we build it for you.`,
    sections: (f) => [
      {
        heading: "1. Pick a size",
        paragraphs: [
          "1:8 cars are 61 to 65 cm long and 1,300 to 1,650 pieces. They are engineering models: the bodywork opens onto an engine, and depending on the car there are moving pistons, a gearbox, working suspension and a DRS wing that opens. One of these fills a shelf or a wall on its own.",
          "Speed Champions cars are about 20 cm long and a few hundred pieces. They are about the shape and the livery, not the mechanics, and they are made to be collected: the whole 2024 grid lines up on one shelf.",
          `If you want one car and you want it to be the centrepiece, go 1:8. If you want the grid, or the budget is under ${or(
            f.from(F1_LARGE),
            "the price of a 1:8 car",
          )}, go Speed Champions.`,
        ],
      },
      {
        heading: "2. Pick a car",
        paragraphs: [
          "Most people pick their team, and that's the right answer. If you don't have one, this is how the 1:8 cars differ:",
          "Red Bull RB20 (2024, 63 cm, 1,639 pieces): the most complete mechanically, with a two-speed gearbox, differential, independent suspension and an opening DRS wing. Ferrari SF-24 (2024, 61 cm, 1,361 pieces): a gearbox you can watch work and a V6 with a spinning turbine, in rosso corsa. McLaren (2022, 65 cm, 1,434 pieces): the longest, with a V6, suspension and a differential, in papaya. Mercedes W14 (2023, 63 cm, 1,643 pieces): the most pieces of the four, all in black, which sits in any room.",
        ],
        picks: F1_LARGE,
      },
      {
        heading: "3. Build it, or have it built",
        paragraphs: [
          "Unassembled comes in numbered bags with a step-by-step guide. A 1:8 car takes about 8 to 12 hours, a Speed Champions car an evening. If you enjoy building, this is the better buy: the engine and gearbox sections are the best part.",
          "Assembled costs a little more. We build the car, check it piece by piece, test every moving part and pack it to arrive safe, ready to put on display.",
        ],
      },
      {
        heading: "4. Decide where it goes",
        paragraphs: [
          `A 1:8 car on a shelf needs about 65 cm of length and 25 to 30 cm of depth. On a wall, it goes in a display frame about 85 cm wide with LED lighting built in. Speed Champions cars fit on a desk, or in a small frame of their own.${
            f.dispatchFramed ? ` Framed orders are dispatched within ${f.dispatchFramed}.` : ""
          }`,
        ],
      },
      {
        heading: "Or start small",
        paragraphs: [
          "Not sure yet? A Speed Champions car of your team is a cheap way to find out whether you enjoy the build. If you love it, the 1:8 version of the same car is the next step up.",
        ],
        picks: ["ferrari-sf24-speed-champions", "red-bull-rb20-speed-champions", "mclaren-mcl38-speed-champions", "mercedes-w15-speed-champions"],
      },
    ],
    faqs: (f) => [
      {
        q: "Which F1 model is best for a first build?",
        a: "A Speed Champions car. If you want a 1:8 car anyway, the Ferrari SF-24 has the fewest pieces of the big cars, and every car comes with a numbered guide.",
      },
      {
        q: "Which 1:8 F1 car has the most working parts?",
        a: "The Red Bull RB20: a V6 with moving pistons, a two-speed gearbox, a differential, independent suspension, steering from the cockpit or the top, and an opening DRS wing.",
      },
      {
        q: "What does an F1 car model cost in Pakistan?",
        a: `Speed Champions cars start${or(fromText(f.from(F1_MINI)), " at the price on each car")}; the 1:8 cars cost${or(
          f.range(F1_LARGE) ? ` ${f.range(F1_LARGE)}` : "",
          " more",
        )} unassembled. Assembled is a little more, and a frame is extra.`,
      },
      NOT_LEGO,
      delivery(f),
    ],
  },

  {
    slug: "how-big-is-a-1-8-f1-model",
    title: "How Big Is a 1:8 F1 Model? Exact Sizes and Space Needed",
    description:
      "A 1:8 F1 car model is 61 to 65 cm long. Exact sizes for each car, how much shelf or wall space you need, and how it compares with Speed Champions.",
    heading: "How big is a 1:8 F1 model?",
    lede: () =>
      "Between 61 and 65 cm long, about 24 to 29 cm wide and 13 to 14 cm tall, depending on the car. That is a little shorter than a 32-inch TV is wide, and about three times the length of a Speed Champions car.",
    sections: (f) => [
      {
        heading: "What 1:8 means",
        paragraphs: [
          "1:8 means the model is an eighth of the size of the real car. A real Formula 1 car is around 5.5 metres long, so an exact 1:8 copy would be close to 69 cm. Brick models round off some shapes, and ours come out at 61 to 65 cm.",
        ],
      },
      {
        heading: "Each car, measured",
        paragraphs: [
          "McLaren (2022): 65 cm long, 29 cm wide, 14 cm tall. 1,434 pieces.",
          "Red Bull RB20 (2024): 63 cm long, 24 cm wide, 14 cm tall. 1,639 pieces.",
          "Mercedes W14 (2023): 63 cm long, 26 cm wide, 13 cm tall. 1,643 pieces.",
          "Ferrari SF-24 (2024): 61 cm long, 24 cm wide, 13 cm tall. 1,361 pieces.",
        ],
        picks: F1_LARGE,
      },
      {
        heading: "How much space you need",
        paragraphs: [
          "On a shelf: about 65 to 70 cm of length and 25 to 30 cm of depth, which most bookshelves and TV units have. Leave a little room around the wings so it isn't knocked when you dust.",
          `On a wall: in its display frame. The frames are 83 to 87 cm wide, 44 to 52 cm tall and 17 to 18 cm deep, with LED lighting built in and a clear front that keeps the dust off.${
            f.dispatchFramed ? ` Framed orders are dispatched within ${f.dispatchFramed}.` : ""
          }`,
        ],
      },
      {
        heading: "Compared with Speed Champions",
        paragraphs: [
          `A Speed Champions car is about 20 cm long, roughly the length of a pencil, and a few hundred pieces. Three of them end to end are about as long as one 1:8 car. They start${or(
            fromText(f.from(F1_MINI)),
            " at a fraction of the price",
          )}, and the framed version is an 11.3-inch frame.`,
        ],
        picks: ["ferrari-sf24-speed-champions", "red-bull-rb20-speed-champions", "mclaren-mcl38-speed-champions", "mercedes-w15-speed-champions"],
      },
      {
        heading: "And the biggest build in the shop",
        paragraphs: [
          "The McLaren P1 hypercar is also 1:8, but at 59 cm long and 3,893 pieces it is more than twice the build of any F1 car here, about 20 hours.",
        ],
        picks: ["mclaren-p1"],
      },
    ],
    faqs: (f) => [
      {
        q: "How long is a 1:8 F1 car model?",
        a: "61 to 65 cm, depending on the car. The McLaren is the longest at 65 cm and the Ferrari the shortest at 61 cm.",
      },
      {
        q: "How long does a 1:8 F1 model take to build?",
        a: "About 8 to 12 hours. Most people spread it over a weekend or a few evenings. If you'd rather not build it, order it assembled.",
      },
      {
        q: "Will it fit on a normal shelf?",
        a: "Yes, if the shelf is at least about 65 cm long and 25 cm deep. Otherwise put it on the wall in a display frame.",
      },
      NOT_LEGO,
      delivery(f),
    ],
  },
]

export const BUYING_GUIDES_PATH = "/buying-guides"
export const guidePath = (g: BuyingGuide) => `${BUYING_GUIDES_PATH}/${g.slug}`
export const BUYING_GUIDE_PATHS = [BUYING_GUIDES_PATH, ...BUYING_GUIDES.map(guidePath)]
