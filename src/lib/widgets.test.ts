import { describe, expect, it } from "vitest";
import { sampleLeads } from "./seed";
import { DEFAULT_WIDGETS, fitWidget, countBefore, explain, GROUPS, METRICS, RANGES, stackData, ticks, widgetData } from "./widgets";

const now = new Date(2026, 5, 10, 12);
const leads = sampleLeads(() => "x", now);

describe("dashboard charts", () => {
  it("adds up to the same total however you group it", () => {
    for (const range of RANGES) for (const m of METRICS) for (const g of GROUPS) {
      const { total, points } = widgetData(leads, { id: "x", type: "bar", title: "", metric: m.id, by: g.id }, range, now);
      expect(points.reduce((n, p) => n + p.value, 0), `${m.id} by ${g.id}, ${range} days`).toBe(total);
    }
  });
  it("counts only the chosen dates", () => {
    const w = DEFAULT_WIDGETS[0];
    expect(widgetData(leads, w, 90, now).total).toBe(leads.length);
    expect(widgetData(leads, w, 7, now).total).toBeLessThan(leads.length);
  });
  it("stacks add up to the same total", () => {
    for (const range of RANGES) for (const g of GROUPS.filter((x) => x.id !== "time")) {
      const w = { id: "x", type: "stack", title: "", metric: "leads", by: g.id } as const;
      const sum = stackData(leads, w, range, now).series.flatMap((s) => s.values).reduce((a, b) => a + b, 0);
      expect(sum, `${g.id}, ${range} days`).toBe(widgetData(leads, w, range, now).total);
    }
  });
  it("compares with the same number of days before", () => {
    const upTo = (n: number) => leads.filter((l) => +now - +new Date(l.createdAt) < n * 86_400_000).length;
    expect(countBefore(leads, "leads", 7, now)).toBe(upTo(14) - upTo(7));
    expect(countBefore(leads, "leads", 90, now)).toBe(0);
  });
  it("says in words what the chart shows", () => {
    const w = { id: "x", type: "bar", title: "", metric: "leads", by: "source" } as const;
    expect(explain(leads, w, 90, now)).toBe("Biggest: Facebook ad, with 10 of 22 people.");
    expect(explain(leads, { ...w, by: "time" }, 30, now)).toBe("Last 15 days: 17 people. The 15 days before: 5.");
    expect(explain(leads, { ...w, by: "band" }, 90, now)).toBe("5 people are Hot. Call them first.");
    expect(explain([], w, 90, now)).toBe("");
  });
  it("fixes charts that cannot show the chosen data", () => {
    const w = DEFAULT_WIDGETS[0];
    expect(fitWidget({ ...w, type: "line", by: "source" }).by).toBe("time");
    expect(fitWidget({ ...w, type: "stack", by: "time" }).by).toBe("source");
    expect(fitWidget({ ...w, type: "donut", by: "time" }).by).toBe("source");
    for (const d of DEFAULT_WIDGETS) expect(fitWidget(d)).toEqual(d);
  });
  it("uses whole steps that reach the top", () => {
    expect(ticks(0)).toEqual([0, 1]);
    expect(ticks(3)).toEqual([0, 1, 2, 3]);
    expect(ticks(22)).toEqual([0, 10, 20, 30]);
  });
});
