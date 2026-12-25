import { describe, expect, it } from "vitest";
import { seedState } from "./seed";
import { DEFAULT_WIDGETS, fitWidget, GROUPS, METRICS, RANGES, ticks, widgetData } from "./widgets";

const now = new Date(2026, 5, 10, 12);
const leads = seedState(now).workspaces[0].leads;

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
  it("fixes charts that cannot show the chosen data", () => {
    const w = DEFAULT_WIDGETS[0];
    expect(fitWidget({ ...w, type: "line", by: "source" }).by).toBe("time");
    expect(fitWidget({ ...w, type: "donut", by: "time" }).by).toBe("source");
    for (const d of DEFAULT_WIDGETS) expect(fitWidget(d)).toEqual(d);
  });
  it("uses whole steps that reach the top", () => {
    expect(ticks(0)).toEqual([0, 1]);
    expect(ticks(3)).toEqual([0, 1, 2, 3]);
    expect(ticks(22)).toEqual([0, 10, 20, 30]);
  });
});
