import type { Field, Lang, Workspace } from "./types";

export const FEATURES: Record<Lang, string[]> = {
  en: ["Parking", "Lift", "Backup power", "24-hour water", "Security guard", "Home loan help"],
  ne: ["पार्किङ", "लिफ्ट", "ब्याकअप बिजुली", "२४ घण्टा पानी", "सुरक्षा गार्ड", "घर कर्जा सहयोग"],
};

export interface Offer {
  name: string; why: string; who: string; facts: [string, string][];
  heads: string[]; sub: string; cta: string;
  ne: { head: string; sub: string; cta: string };
  ad: string; reel: string[];
}

/** Written by hand for now. A language model can return the same shape later. */
export const OFFERS: Offer[] = [
  {
    name: "Free visit with pick-up",
    why: "People decide after they see the home. A free ride makes the visit easy.",
    who: "families who rent now",
    facts: [
      [
        "What they want",
        "A safe home of their own, near schools"
      ],
      [
        "What worries them",
        "Bank loans, water supply and hidden costs"
      ],
      [
        "Where they are",
        "On Facebook in the evening, often on a phone"
      ],
      [
        "Ready to act",
        "Within 3 months"
      ]
    ],
    heads: [
      "Come and see your new home this Saturday",
      "Stop paying rent. See a home you can own",
      "Your family’s new home is one visit away"
    ],
    sub: "We pick you up, show you the apartment, and explain the bank loan the same day.",
    cta: "Book my free visit",
    ne: {
      head: "यो शनिबार आफ्नो नयाँ घर हेर्न आउनुहोस्",
      sub: "हामी तपाईंलाई लिन आउँछौं, अपार्टमेन्ट देखाउँछौं, र त्यही दिन बैंक कर्जाबारे बुझाउँछौं।",
      cta: "निःशुल्क भ्रमण बुक गर्नुहोस्"
    },
    ad: "Still paying rent every month?\n\nCome and see our apartments in {area}. We pick you up, show you around and explain the bank loan. The visit is free.",
    reel: [
      "Paying rent every month?",
      "See a home you can own",
      "We pick you up for free",
      "Book your visit today"
    ]
  },
  {
    name: "First month free",
    why: "Moving costs a lot at the start. This lowers the first payment on a 12-month rental.",
    who: "working people who need to move soon",
    facts: [
      [
        "What they want",
        "A clean, ready flat close to work"
      ],
      [
        "What worries them",
        "Big deposits and power cuts"
      ],
      [
        "Where they are",
        "On Instagram, at lunch and at night"
      ],
      [
        "Ready to act",
        "Within 1 month"
      ]
    ],
    heads: [
      "Rent for 12 months. Your first month is free",
      "Move in now, pay from next month",
      "A ready apartment, with one month free"
    ],
    sub: "Clean, ready apartments. Choose your flat, sign for 12 months, and the first month is on us.",
    cta: "See free flats",
    ne: {
      head: "१२ महिना भाडामा लिनुहोस्, पहिलो महिना निःशुल्क",
      sub: "सफा र तयार अपार्टमेन्ट। १२ महिनाको सम्झौता गर्नुहोस्, पहिलो महिनाको भाडा लाग्दैन।",
      cta: "खाली फ्ल्याट हेर्नुहोस्"
    },
    ad: "Moving soon?\n\nRent a ready apartment in {area} for 12 months and get the first month free. Message us to see which flats are open.",
    reel: [
      "Need to move soon?",
      "This flat is ready now",
      "Bring your bags and move in",
      "First month free. Message us"
    ]
  },
  {
    name: "Video tour on WhatsApp",
    why: "Many buyers live abroad and cannot visit. A video tour lets them choose from anywhere.",
    who: "Nepalis abroad buying for parents",
    facts: [
      [
        "What they want",
        "A comfortable home for their parents"
      ],
      [
        "What worries them",
        "Trust, papers and paying from abroad"
      ],
      [
        "Where they are",
        "On Facebook and WhatsApp, in other time zones"
      ],
      [
        "Ready to act",
        "Within 3 to 6 months"
      ]
    ],
    heads: [
      "Living abroad? See the home on WhatsApp",
      "A good home for your parents in Nepal",
      "Tour the apartment from anywhere"
    ],
    sub: "Get a live video tour, the floor plan and the full price list, all on WhatsApp.",
    cta: "Book my video tour",
    ne: {
      head: "विदेशमा हुनुहुन्छ? WhatsApp मै घर हेर्नुहोस्",
      sub: "भिडियो टुर, फ्लोर प्लान र पूरा मूल्य सूची WhatsApp मै पाउनुहोस्।",
      cta: "भिडियो टुर बुक गर्नुहोस्"
    },
    ad: "Living abroad and looking for a home for your parents?\n\nSee our apartments in {area} on a live WhatsApp video tour. We send the floor plan and full price list too.",
    reel: [
      "Far from home?",
      "See every room by video",
      "We walk you through it live",
      "Book your WhatsApp tour"
    ]
  },
];

const LOCAL: Field[] = ["head", "sub", "cta"];

export const editKey = (offer: number, field: Field, lang: Lang) => `${offer}.${field}.${LOCAL.includes(field) ? lang : "en"}`;

/** The owner's wording if there is one, otherwise the AI's. */
export function copyOf(ws: Pick<Workspace, "lang" | "edits" | "offer" | "business">, field: Field, lang: Lang = ws.lang): string {
  const edited = ws.edits[editKey(ws.offer, field, lang)];
  if (edited !== undefined) return edited;
  const o = OFFERS[ws.offer];
  switch (field) {
    case "head": return lang === "ne" ? o.ne.head : o.heads[0];
    case "sub": return lang === "ne" ? o.ne.sub : o.sub;
    case "cta": return lang === "ne" ? o.ne.cta : o.cta;
    case "ad": return o.ad.replace("{area}", () => ws.business.area);
    default: return o.reel[Number(field[1])];
  }
}

export const isLive = (ws: Pick<Workspace, "approved">) => ws.approved.page && ws.approved.ad && ws.approved.reel;

export type SetupStep = "setup" | "offer" | "marketing" | "live";
export function nextSetupStep(ws: Workspace): SetupStep {
  if (isLive(ws)) return "live";
  if (!ws.done?.setup) return "setup";
  return ws.done.offer ? "marketing" : "offer";
}
