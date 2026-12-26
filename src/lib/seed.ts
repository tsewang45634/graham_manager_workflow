import { LOST_REASONS, ONBOARDING } from "./leads";
import type { EventType, Lead, Source, Stage, Want, Workspace } from "./types";

/* name, wants, bedrooms, source, events, stage, days ago, [visit in days, hour], lost reason */
type Row = [string, Want, number, Source, string, Stage, number, ([number, number] | null)?, number?];
const ROWS: Row[] = [
  ["Sunita Maharjan", "Buy", 3, "facebook", "form match opened replied prices clicked booked", "booked", 2, [1,11]],
  ["Bikash Thapa", "Buy", 3, "facebook", "form match opened replied prices", "contacted", 1],
  ["Pema Lama", "Rent", 2, "instagram", "form match opened replied clicked", "contacted", 1],
  ["Rajesh Adhikari", "Buy", 3, "referral", "form match opened replied clicked booked", "booked", 4, [2,14]],
  ["Nisha Gurung", "Rent", 2, "instagram", "form opened replied clicked booked", "booked", 3, [1,16]],
  ["Anil Karki", "Buy", 2, "google", "form match opened prices", "new", 0],
  ["Sabina Rai", "Rent", 1, "instagram", "form opened replied", "contacted", 2],
  ["Dipak Shah", "Buy", 3, "facebook", "form match opened", "new", 1],
  ["Kabita Basnet", "Rent", 2, "facebook", "form opened prices", "new", 3],
  ["Tenzin Sherpa", "Buy", 2, "facebook", "form match opened prices silent", "contacted", 8],
  ["Roshan Tamang", "Rent", 1, "instagram", "form opened", "new", 2],
  ["Manisha Joshi", "Rent", 2, "google", "form", "new", 0],
  ["Suresh Yadav", "Buy", 3, "facebook", "form opened silent", "contacted", 9],
  ["Gita Poudel", "Rent", 1, "google", "form bounced", "new", 5],
  ["Hari Bhandari", "Buy", 2, "instagram", "form opened silent", "contacted", 12],
  ["Laxmi Shakya", "Buy", 3, "referral", "form match opened replied prices clicked booked", "won", 18],
  ["Prakash KC", "Rent", 2, "facebook", "form match opened replied clicked booked", "won", 15],
  ["Asmita Dahal", "Rent", 2, "instagram", "form match opened replied booked", "won", 13],
  ["Naresh Magar", "Buy", 2, "facebook", "form match opened replied prices booked", "lost", 20, null, 1],
  ["Rita Khadka", "Buy", 3, "facebook", "form match opened prices", "lost", 16, null, 0],
  ["Santosh Pandey", "Rent", 1, "google", "form opened silent clicked booked", "lost", 17, null, 2],
  ["Mina Chaudhary", "Buy", 3, "facebook", "form opened replied prices", "lost", 14, null, 0],
];

export const slugify = (name: string) => name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "business";

/** The server changes the slug when another business already uses it. */
export function emptyWorkspace(id: string, name: string): Workspace {
  return {
    id, slug: slugify(name),
    business: { name, about: "", area: "Kathmandu", buy: "Rs 1.2 crore", rent: "Rs 35,000 a month" },
    features: [0, 3], lang: "en", offer: 0,
    approved: { page: false, ad: false, reel: false }, edits: {},
    instant: {
      en: "Namaste {name}! Thank you for asking about our apartments in {area}.\n\nWhen would you like to visit?",
      ne: "नमस्ते {name}! {area} को अपार्टमेन्टबारे सोध्नुभएकोमा धन्यवाद।\n\nभ्रमण कहिले गर्न चाहनुहुन्छ?",
    },
    followUps: [
      { id: "d1", label: "Day 1", day: 1, on: true, text: "Hi {name}, do you have any questions about the apartments in {area}? You can reply here." },
      { id: "d3", label: "Day 3", day: 3, on: true, text: "Hi {name}, would you like to see the apartment this week? Pick a time that suits you." },
      { id: "d7", label: "Day 7", day: 7, on: true, text: "Hi {name}, we can keep you updated on new homes in {area}. Is that okay?" },
      { id: "monthly", label: "Every month", day: 30, on: true, text: "Hi {name}, here are this month's homes from {business}." },
    ],
    leads: [],
  };
}

function seedLead([name, want, bedrooms, source, events, stage, age, visit, lost]: Row, i: number, now: Date): Lead {
  const created = new Date(now);
  created.setDate(created.getDate() - age);
  const at = created.toISOString();
  let visitAt: Date | null = null;
  if (visit) { visitAt = new Date(now); visitAt.setDate(visitAt.getDate() + visit[0]); visitAt.setHours(visit[1], 0, 0, 0); }
  return {
    id: "", name, phone: `98XXXXXX${10 + i * 3}`, want, bedrooms, source, createdAt: at, stage,
    events: events.split(" ").map((type) => ({ type: type as EventType, at })),
    visit: visitAt && { at: visitAt.toISOString(), missed: false },
    lostReason: lost === undefined ? null : LOST_REASONS[lost],
    onboarding: ONBOARDING.map((_, step) => stage === "won" && step < 3), notes: [],
  };
}

/** Made-up people to try the app with. They are marked, so the owner can take them out again. */
export const sampleLeads = (newId: () => string, now = new Date()): Lead[] => ROWS.map((row, i) => ({ ...seedLead(row, i, now), id: newId(), sample: true }));
