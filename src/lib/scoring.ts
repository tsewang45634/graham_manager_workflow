import type { Band, EventType, Lead } from "./types";

/** Starting points from the Grahak Manager plan. Change them here only. */
export const EVENTS: Record<EventType, { label: string; points: number }> = {
  form: { label: "Filled in the form", points: 10 },
  match: { label: "Good match for your homes", points: 15 },
  opened: { label: "Read the message", points: 5 },
  replied: { label: "Replied to us", points: 20 },
  prices: { label: "Looked at prices", points: 15 },
  clicked: { label: "Looked at visit times", points: 20 },
  booked: { label: "Booked a visit", points: 40 },
  silent: { label: "No reply for 7 days", points: -10 },
  bounced: { label: "Our message did not arrive", points: -20 },
};

export const HOT_FROM = 50;
export const WARM_FROM = 21;

type Scored = Pick<Lead, "events">;

export const has = (lead: Scored, type: EventType) => lead.events.some((e) => e.type === type);

export const scoreOf = (lead: Scored) =>
  Math.max(0, lead.events.reduce((sum, e) => sum + EVENTS[e.type].points, 0));

/** A booked visit is always Hot. */
export function bandOf(lead: Scored): Band {
  const score = scoreOf(lead);
  if (has(lead, "booked") || score >= HOT_FROM) return "Hot";
  return score >= WARM_FROM ? "Warm" : "Cold";
}

export const isOpen = (lead: Pick<Lead, "stage">) => lead.stage !== "won" && lead.stage !== "lost";
