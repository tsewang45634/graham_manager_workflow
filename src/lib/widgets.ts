import { daysBetween } from "./dates";
import { SOURCES, STAGES } from "./leads";
import { bandOf, has, isOpen } from "./scoring";
import type { Band, ChartType, GroupBy, Lead, Metric, Widget } from "./types";

export const CHARTS: { id: ChartType; label: string }[] = [
  { id: "number", label: "Number" }, { id: "donut", label: "Circle" }, { id: "line", label: "Line" },
  { id: "bar", label: "Bars up" }, { id: "hbar", label: "Bars across" }, { id: "table", label: "Table" },
];
export const METRICS: { id: Metric; label: string }[] = [
  { id: "leads", label: "People who asked" }, { id: "hot", label: "Hot people" }, { id: "booked", label: "Visits booked" },
  { id: "won", label: "New customers" }, { id: "lost", label: "People we lost" },
];
export const GROUPS: { id: GroupBy; label: string }[] = [
  { id: "source", label: "Where they came from" }, { id: "band", label: "Hot, Warm or Cold" }, { id: "stage", label: "Step" },
  { id: "want", label: "Buy or rent" }, { id: "time", label: "Date they asked" },
];
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export const DEFAULT_WIDGETS: Widget[] = [
  { id: "people", type: "number", title: "People who asked", metric: "leads", by: "source" },
  { id: "hot", type: "number", title: "Hot people now", metric: "hot", by: "source" },
  { id: "visits", type: "number", title: "Visits booked", metric: "booked", by: "source" },
  { id: "won", type: "number", title: "New customers", metric: "won", by: "source" },
  { id: "from", type: "donut", title: "Where people come from", metric: "leads", by: "source" },
  { id: "over-time", type: "line", title: "People over time", metric: "leads", by: "time" },
  { id: "visits-from", type: "bar", title: "Visits by where they came from", metric: "booked", by: "source" },
  { id: "bands", type: "donut", title: "Hot, Warm and Cold", metric: "leads", by: "band" },
  { id: "steps", type: "hbar", title: "People at each step", metric: "leads", by: "stage" },
  { id: "want", type: "table", title: "Buy or rent", metric: "leads", by: "want" },
];

/** A line needs dates, and a circle cannot show them. */
export function fitWidget(w: Widget): Widget {
  if (w.type === "line" && w.by !== "time") return { ...w, by: "time" };
  if (w.type === "donut" && w.by === "time") return { ...w, by: "source" };
  return w;
}
export const groupsFor = (type: ChartType) => GROUPS.filter((g) => (type === "line" ? g.id === "time" : type === "donut" ? g.id !== "time" : true));

const COUNTS: Record<Metric, (l: Lead) => boolean> = {
  leads: () => true,
  hot: (l) => isOpen(l) && bandOf(l) === "Hot",
  booked: (l) => has(l, "booked") || l.stage === "won",
  won: (l) => l.stage === "won",
  lost: (l) => l.stage === "lost",
};

/** `color` is a chart colour slot. It belongs to the thing, so it never changes with the numbers. */
export interface Point { label: string; value: number; color: number }

const BANDS: { id: Band; color: number }[] = [{ id: "Hot", color: 8 }, { id: "Warm", color: 4 }, { id: "Cold", color: 1 }];
const BUCKETS: Record<Range, { size: number; count: number }> = { 7: { size: 1, count: 7 }, 30: { size: 3, count: 10 }, 90: { size: 10, count: 9 } };

export function widgetData(leads: Lead[], w: Widget, range: Range, now = new Date()): { total: number; points: Point[] } {
  const age = (l: Lead) => daysBetween(new Date(l.createdAt), now);
  const own = leads.filter((l) => age(l) < range && COUNTS[w.metric](l));
  const count = (test: (l: Lead) => boolean) => own.filter(test).length;
  let points: Point[];
  switch (w.by) {
    case "source": points = SOURCES.map((s, i) => ({ label: s.label, value: count((l) => l.source === s.id), color: i + 1 })); break;
    case "band": points = BANDS.map((b) => ({ label: b.id, value: count((l) => bandOf(l) === b.id), color: b.color })); break;
    case "stage": points = STAGES.map((s, i) => ({ label: s.label, value: count((l) => l.stage === s.id), color: i + 1 })); break;
    case "want": points = (["Buy", "Rent"] as const).map((x, i) => ({ label: x, value: count((l) => l.want === x), color: i + 1 })); break;
    case "time": {
      const { size, count: n } = BUCKETS[range];
      points = Array.from({ length: n }, (_, i) => {
        const oldest = (n - i) * size - 1;
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - oldest);
        // A clock that is slightly ahead gives a negative age. That still counts as today.
        return { label: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }), value: count((l) => Math.floor(Math.max(0, age(l)) / size) === n - 1 - i), color: 1 };
      });
    }
  }
  return { total: own.length, points };
}

/** Clean steps for the side of a chart, always whole numbers. */
export function ticks(max: number): number[] {
  const rough = Math.max(1, max) / 4;
  const base = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * base).find((s) => s >= rough)!);
  return Array.from({ length: Math.ceil(Math.max(1, max) / step) + 1 }, (_, i) => i * step);
}
