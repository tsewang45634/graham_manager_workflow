import { daysBetween } from "./dates";
import { SOURCES, STAGES } from "./leads";
import { bandOf, has, isOpen } from "./scoring";
import type { Band, ChartType, GroupBy, Lead, Metric, Widget } from "./types";

export const CHARTS: { id: ChartType; label: string }[] = [
  { id: "number", label: "Number" }, { id: "donut", label: "Circle" }, { id: "line", label: "Line" }, { id: "stack", label: "Colour bars" },
  { id: "bar", label: "Bars up" }, { id: "hbar", label: "Bars across" }, { id: "table", label: "Table" },
];
export const METRICS: { id: Metric; label: string }[] = [
  { id: "leads", label: "People who asked" }, { id: "hot", label: "Hot people" }, { id: "booked", label: "Visits booked" },
  { id: "won", label: "New customers" }, { id: "lost", label: "People who said no" },
];
export const GROUPS: { id: GroupBy; label: string }[] = [
  { id: "source", label: "Where they came from" }, { id: "band", label: "Hot, Warm or Cold" }, { id: "stage", label: "Step" },
  { id: "want", label: "Buy or rent" }, { id: "time", label: "Date they asked" },
];
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export const DEFAULT_WIDGETS: Widget[] = [
  { id: "people", type: "number", title: "People who asked", metric: "leads", by: "source" },
  { id: "hot", type: "number", title: "People to call now", metric: "hot", by: "source" },
  { id: "visits", type: "number", title: "Visits booked", metric: "booked", by: "source" },
  { id: "won", type: "number", title: "New customers", metric: "won", by: "source" },
  { id: "over-time", type: "line", title: "People and visits", metric: "leads", by: "time", vs: "booked", wide: true },
  { id: "from-time", type: "stack", title: "New people, by where they came from", metric: "leads", by: "source" },
  { id: "from", type: "donut", title: "Where people come from", metric: "leads", by: "source" },
  { id: "visits-from", type: "bar", title: "Where visits come from", metric: "booked", by: "source" },
  { id: "bands", type: "donut", title: "Who is ready to buy", metric: "leads", by: "band" },
];

/** A line needs dates. A circle cannot show them, and stacked bars always do, so both need another group. */
const noDates = (type: ChartType) => type === "donut" || type === "stack";
export function fitWidget(w: Widget): Widget {
  if (w.vs === w.metric) return fitWidget({ ...w, vs: undefined });
  if (w.type === "line" && w.by !== "time") return { ...w, by: "time" };
  if (noDates(w.type) && w.by === "time") return { ...w, by: "source" };
  return w;
}
export const groupsFor = (type: ChartType) => GROUPS.filter((g) => (type === "line" ? g.id === "time" : noDates(type) ? g.id !== "time" : true));

const COUNTS: Record<Metric, (l: Lead) => boolean> = {
  leads: () => true,
  hot: (l) => isOpen(l) && bandOf(l) === "Hot",
  booked: (l) => has(l, "booked") || l.stage === "won",
  won: (l) => l.stage === "won",
  lost: (l) => l.stage === "lost",
};

/** `color` is a chart colour slot. It belongs to the thing, so it never changes with the numbers. */
export interface Point { label: string; value: number; color: number }

const BANDS: { id: Band; color: number }[] = [{ id: "Hot", color: 8 }, { id: "Warm", color: 2 }, { id: "Cold", color: 6 }];
const BUCKETS: Record<Range, { size: number; count: number }> = { 7: { size: 1, count: 7 }, 30: { size: 3, count: 10 }, 90: { size: 10, count: 9 } };

const ageOf = (l: Lead, now: Date) => daysBetween(new Date(l.createdAt), now);

/** The dates along the bottom of a chart, and which leads belong to each. */
function buckets(range: Range, now: Date) {
  const { size, count } = BUCKETS[range];
  return Array.from({ length: count }, (_, i) => {
    const oldest = (count - i) * size - 1;
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - oldest);
    return {
      label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      // A clock that is slightly ahead gives a negative age. That still counts as today.
      holds: (l: Lead) => Math.floor(Math.max(0, ageOf(l, now)) / size) === count - 1 - i,
    };
  });
}

/** How many there were in the same number of days before this range. */
export const countBefore = (leads: Lead[], metric: Metric, range: Range, now = new Date()) =>
  leads.filter((l) => { const age = ageOf(l, now); return age >= range && age < range * 2 && COUNTS[metric](l); }).length;

export interface Stack { labels: string[]; series: { label: string; color: number; values: number[] }[] }

/** One bar for each date, split by the chosen group. */
export function stackData(leads: Lead[], w: Widget, range: Range, now = new Date()): Stack {
  const times = buckets(range, now);
  const parts = times.map((t) => widgetData(leads.filter(t.holds), w, range, now).points);
  return { labels: times.map((t) => t.label), series: parts[0].map((p, i) => ({ label: p.label, color: p.color, values: parts.map((x) => x[i].value) })) };
}

export function widgetData(leads: Lead[], w: Widget, range: Range, now = new Date()): { total: number; points: Point[] } {
  const age = (l: Lead) => ageOf(l, now);
  const own = leads.filter((l) => age(l) < range && COUNTS[w.metric](l));
  const count = (test: (l: Lead) => boolean) => own.filter(test).length;
  let points: Point[];
  switch (w.by) {
    case "source": points = SOURCES.map((s, i) => ({ label: s.label, value: count((l) => l.source === s.id), color: i + 1 })); break;
    // People who already said yes or no are not Hot, Warm or Cold any more.
    case "band": points = [...BANDS.map((b) => ({ label: b.id as string, value: count((l) => isOpen(l) && bandOf(l) === b.id), color: b.color })), { label: "Finished", value: count((l) => !isOpen(l)), color: 0 }]; break;
    case "stage": points = STAGES.map((s, i) => ({ label: s.label, value: count((l) => l.stage === s.id), color: i + 1 })); break;
    case "want": points = (["Buy", "Rent"] as const).map((x, i) => ({ label: x, value: count((l) => l.want === x), color: i + 1 })); break;
    case "time": points = buckets(range, now).map((t) => ({ label: t.label, value: count(t.holds), color: 1 }));
  }
  return { total: own.length, points };
}

const NOUNS: Record<Metric, [one: string, many: string]> = {
  leads: ["person", "people"], hot: ["Hot person", "Hot people"], booked: ["visit", "visits"], won: ["customer", "customers"], lost: ["person said no", "people said no"],
};

/** One plain sentence that says what a chart shows. */
export function explain(leads: Lead[], w: Widget, range: Range, now = new Date()): string {
  const { total, points } = widgetData(leads, w, range, now);
  const amount = (n: number) => `${n} ${NOUNS[w.metric][n === 1 ? 0 : 1]}`;
  if (!total) return "";
  if (w.by === "time") {
    const half = Math.floor(points.length / 2), days = half * BUCKETS[range].size;
    const sum = (list: Point[]) => list.reduce((n, p) => n + p.value, 0);
    return `Last ${days} days: ${amount(sum(points.slice(-half)))}. The ${days} days before: ${sum(points.slice(-half * 2, -half))}.`;
  }
  if (w.by === "band" && w.metric === "leads") {
    const hot = points[0].value;
    return hot ? `${hot} ${hot === 1 ? "person is" : "people are"} Hot. Call them first.` : "No one is Hot now. We keep sending messages.";
  }
  const most = Math.max(...points.map((p) => p.value));
  const best = points.filter((p) => p.value === most).map((p) => p.label);
  return best.length === 1 ? `Biggest: ${best[0]}, with ${most} of ${amount(total)}.` : `Biggest: ${best.slice(0, -1).join(", ")} and ${best.at(-1)}, with ${most} each.`;
}

/** Clean steps for the side of a chart, always whole numbers. */
export function ticks(max: number): number[] {
  const rough = Math.max(1, max) / 4;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * base).find((s) => s >= rough)!);
  return Array.from({ length: Math.ceil(Math.max(1, max) / step) + 1 }, (_, i) => i * step);
}
