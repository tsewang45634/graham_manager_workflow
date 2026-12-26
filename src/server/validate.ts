import { z } from "zod";
import type { Lead } from "@/lib/types";
import type { Change, Settings } from "@/lib/sync";

/* Nothing from a browser is trusted. The sizes are a little over what the screens allow. */
const text = (max: number) => z.string().max(max);
const when = z.iso.datetime();
const lang = z.enum(["en", "ne"]);
const yes = z.boolean().optional();

export const leadSchema = z.object({
  id: z.uuid(), name: text(80), phone: z.string().regex(/^(9\d{9}|98X{6}\d{2})$/), want: z.enum(["Buy", "Rent"]), bedrooms: z.int().min(0).max(20),
  source: z.enum(["facebook", "instagram", "google", "referral", "direct"]), createdAt: when, stage: z.enum(["new", "contacted", "booked", "won", "lost"]),
  events: z.array(z.object({ type: z.enum(["form", "match", "opened", "replied", "prices", "clicked", "booked", "silent", "bounced"]), at: when })).max(20),
  visit: z.object({ at: when, missed: z.boolean() }).nullable(), lostReason: text(100).nullable(), onboarding: z.array(z.boolean()).max(20),
  notes: z.array(z.object({ at: when, text: text(400) })).max(500), sample: yes,
}) satisfies z.ZodType<Lead>;

export const settingsSchema = z.object({
  business: z.object({ name: text(60), about: text(400), area: text(80), buy: text(50), rent: text(50) }),
  features: z.array(z.int().min(0).max(20)).max(20), lang, offer: z.int().min(0).max(2),
  done: z.object({ setup: yes, offer: yes }).optional(), approved: z.object({ page: z.boolean(), ad: z.boolean(), reel: z.boolean() }),
  edits: z.record(z.string().regex(/^[0-2]\.(head|sub|cta|ad|r[0-3])\.(en|ne)$/), text(700)), instant: z.object({ en: text(700), ne: text(700) }),
  followUps: z.array(z.object({ id: text(20), label: text(40), day: z.int().min(0).max(365), on: z.boolean(), text: text(700) })).max(20),
  widgets: z.array(z.object({
    id: text(50), type: z.enum(["number", "donut", "line", "stack", "bar", "hbar", "table"]), title: text(60), metric: z.enum(["leads", "hot", "booked", "won", "lost"]),
    by: z.enum(["source", "band", "stage", "want", "time"]), vs: z.enum(["leads", "hot", "booked", "won", "lost"]).optional(), wide: yes,
  })).max(60).optional(),
}) satisfies z.ZodType<Settings>;

const version = z.int().min(1);
export const changeSchema = z.object({
  businessId: z.uuid(), settings: z.object({ value: settingsSchema, version }).optional(),
  leads: z.array(z.object({ value: leadSchema, version: version.nullable() })).max(500), removed: z.array(z.uuid()).max(500),
}) satisfies z.ZodType<Change>;

export const newBusinessSchema = z.object({ name: z.string().trim().min(1).max(40), sample: z.boolean() });
export const publicFormSchema = z.object({
  form: z.object({ name: text(60), phone: text(30), want: z.enum(["Buy", "Rent"]), when: z.enum(["soon", "later", "looking"]), agree: z.boolean() }),
  source: text(30).nullable(), sawPrices: z.boolean(), /** People never see this box. Robots fill it in. */ website: text(200),
});
export const ticketSchema = z.object({ ticket: z.string().regex(/^[a-f0-9]{64}$/), visitAt: when.nullable() });
