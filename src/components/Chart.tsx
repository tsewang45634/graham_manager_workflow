"use client";
import { useEffect, useId, useRef, useState } from "react";
import type { Lead, Metric, Widget } from "@/lib/types";
import { countBefore, METRICS, stackData, ticks, widgetData, type Point, type Range, type Stack } from "@/lib/widgets";

type Tip = { x: number; y: number; title: string; rows: { label?: string; value: number; color?: number }[] } | null;
type PlotProps = { points: Point[]; width: number; tip: (t: Tip) => void };
const paint = (color: number) => `var(--c${color})`;
const nameOf = (metric: Metric) => METRICS.find((m) => m.id === metric)!.label;
const H = 250;

export function Chart({ widget, leads, range }: { widget: Widget; leads: Lead[]; range: Range }) {
  const { total, points } = widgetData(leads, widget, range);
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [tip, setTip] = useState<Tip>(null);
  useEffect(() => {
    if (!box.current) return;
    const size = new ResizeObserver(([e]) => setWidth(Math.floor(e.contentRect.width)));
    size.observe(box.current);
    return () => size.disconnect();
  }, []);

  if (widget.type === "number") return <Figure widget={widget} leads={leads} range={range} total={total} />;
  const metric = nameOf(widget.metric);
  const vs = widget.type === "line" && widget.vs ? { label: nameOf(widget.vs), points: widgetData(leads, { ...widget, metric: widget.vs }, range).points } : null;
  const stack = widget.type === "stack" ? stackData(leads, widget, range) : null;
  const table = stack ? (
    <table>
      <thead><tr><th>From this date</th>{stack.series.map((s) => <th key={s.label}>{s.label}</th>)}</tr></thead>
      <tbody>{stack.labels.map((l, i) => <tr key={l}><td>{l}</td>{stack.series.map((s) => <td key={s.label}>{s.values[i]}</td>)}</tr>)}</tbody>
    </table>
  ) : (
    <table>
      <thead><tr><th>{widget.by === "time" ? "From this date" : "Group"}</th><th>{metric}</th>{vs && <th>{vs.label}</th>}</tr></thead>
      <tbody>{points.map((p, i) => <tr key={p.label}><td>{p.label}</td><td>{p.value}</td>{vs && <td>{vs.points[i].value}</td>}</tr>)}</tbody>
    </table>
  );
  if (widget.type === "table") return <div className="body" style={{ alignItems: "start" }}>{table}</div>;
  if (!total) return <div className="body"><p className="dim" style={{ textAlign: "center" }}>Nothing to show for these dates.</p></div>;

  const props = { points, width, tip: setTip };
  return (
    <div className="body">
      {vs && <Keys items={[{ label: metric, color: 1 }, { label: vs.label, color: 2 }]} />}
      {stack && <Keys items={stack.series} />}
      <div ref={box} style={{ position: "relative" }} onPointerLeave={() => setTip(null)}>
        {widget.type === "donut" ? <Donut points={points} total={total} />
          : width > 0 && (widget.type === "line" ? <Line {...props} label={metric} vs={vs} /> : stack ? <Stacked stack={stack} width={width} tip={setTip} /> : widget.type === "bar" ? <Columns {...props} /> : <Rows {...props} />)}
        {tip && <div className="tip" style={{ left: Math.min(Math.max(tip.x, 78), width - 78), top: tip.y }}>
          <span>{tip.title}</span>
          {tip.rows.map((r) => <span key={r.label ?? "value"}>{r.color !== undefined && <i style={{ background: paint(r.color) }} />}<b>{r.value}</b>{r.label}</span>)}
        </div>}
      </div>
      <div className="hidden">{table}</div>
    </div>
  );
}

const Keys = ({ items }: { items: { label: string; color: number }[] }) => (
  <ul className="keys">{items.map((k) => <li key={k.label}><i style={{ background: paint(k.color) }} />{k.label}</li>)}</ul>
);

const SPARK: Record<Metric, number> = { leads: 1, hot: 8, booked: 3, won: 6, lost: 4 };

/** One big number, how it compares with before, and its small trend line. */
function Figure({ widget, leads, range, total }: { widget: Widget; leads: Lead[]; range: Range; total: number }) {
  const id = useId();
  const before = countBefore(leads, widget.metric, range);
  const { points } = widgetData(leads, { ...widget, by: "time" }, range);
  const top = Math.max(1, ...points.map((p) => p.value));
  const line = curve(points.map((p, i) => [(i / (points.length - 1)) * 100, 36 - (p.value / top) * 32]));
  const color = paint(SPARK[widget.metric]);
  const change = total - before;
  return (
    <div className="body number">
      <p className="figure">{total.toLocaleString("en-IN")}</p>
      <p className="dim">{!before ? `in the last ${range} days` : change ? `${Math.abs(change)} ${change > 0 ? "more" : "fewer"} than before` : "same as before"}</p>
      <svg className="spark" viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.32" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <path d={`${line}V40H0Z`} fill={`url(#${id})`} /><path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
    </div>
  );
}

/** A smooth line through every point that never goes above or below the real values (Fritsch and Carlson). */
function curve(at: [number, number][]): string {
  const n = at.length;
  if (n < 2) return n ? `M${at[0]}` : "";
  const slope = at.slice(1).map(([x, y], i) => (y - at[i][1]) / (x - at[i][0]));
  const lean = at.map((_, i) => {
    if (i === 0 || i === n - 1) return slope[i === 0 ? 0 : n - 2];
    const [a, b] = [slope[i - 1], slope[i]];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return at.slice(1).reduce((d, [x, y], i) => {
    const [x0, y0] = at[i], third = (x - x0) / 3;
    return `${d}C${x0 + third} ${y0 + lean[i] * third} ${x - third} ${y - lean[i + 1] * third} ${x} ${y}`;
  }, `M${at[0][0]} ${at[0][1]}`);
}

/** Every value is written in the list, so the colours never have to be told apart. */
function Donut({ points, total }: { points: Point[]; total: number }) {
  const shown = points.filter((p) => p.value);
  const R = 68, around = 2 * Math.PI * R, gap = shown.length > 1 ? 4 : 0;
  const starts = shown.map((_, i) => shown.slice(0, i).reduce((n, p) => n + p.value, 0));
  return (
    <div className="donut">
      <svg viewBox="0 0 172 172" role="img" aria-label={`Total ${total}`}>
        <g transform="rotate(-90 86 86)" fill="none" strokeWidth="24">
          {shown.map((p, i) => <circle key={p.label} className="mark" cx="86" cy="86" r={R} stroke={paint(p.color)} strokeDasharray={`${Math.max(1, (p.value / total) * around - gap)} ${around}`} strokeDashoffset={-(starts[i] / total) * around}><title>{`${p.label}: ${p.value}`}</title></circle>)}
        </g>
        <text x="86" y="88" textAnchor="middle" fontSize="32" fontWeight="600" fill="var(--ink)">{total}</text>
        <text x="86" y="107" textAnchor="middle" fontSize="13" fill="var(--dim)">in total</text>
      </svg>
      <ul className="legend">{points.map((p) => <li key={p.label}><i style={{ background: paint(p.color) }} />{p.label}<b>{p.value}</b><span className="dim">{Math.round((p.value / total) * 100)}%</span></li>)}</ul>
    </div>
  );
}

function Grid({ steps, y, left, width }: { steps: number[]; y: (v: number) => number; left: number; width: number }) {
  return <>{steps.map((v) => <g key={v}><line x1={left} x2={width} y1={y(v)} y2={y(v)} stroke="var(--grid)" /><text x={left - 8} y={y(v) + 5} textAnchor="end">{v}</text></g>)}</>;
}

function Line({ points, width, tip, label, vs }: PlotProps & { label: string; vs: { label: string; points: Point[] } | null }) {
  const id = useId();
  const [at, setAt] = useState<number | null>(null);
  const lines = [{ label, points, color: 1 }, ...(vs ? [{ ...vs, color: 2 }] : [])];
  const steps = ticks(Math.max(...lines.flatMap((l) => l.points.map((p) => p.value)))), top = steps[steps.length - 1];
  const left = 30, right = width - 16, bottom = H - 30;
  const x = (i: number) => left + 10 + (i / (points.length - 1)) * (right - left - 10);
  const y = (v: number) => bottom - (v / top) * (bottom - 14);
  const every = Math.ceil(points.length / Math.max(2, Math.floor((right - left) / 72)));
  const path = (list: Point[]) => curve(list.map((p, i) => [x(i), y(p.value)]));
  const show = (i: number | null) => {
    setAt(i);
    tip(i === null ? null : { x: x(i), y: Math.min(...lines.map((l) => y(l.points[i].value))), title: `From ${points[i].label}`, rows: lines.map((l) => ({ label: l.label, value: l.points[i].value, color: l.color })) });
  };
  return (
    <svg className="plot" role="group" aria-label="Line chart. Use the left and right arrow keys to read each value." tabIndex={0}
      onPointerMove={(e) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left; show(Math.min(points.length - 1, Math.max(0, Math.round(((px - left - 10) / (right - left - 10)) * (points.length - 1))))); }}
      onPointerLeave={() => show(null)} onBlur={() => show(null)}
      onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); show(Math.min(points.length - 1, Math.max(0, (at ?? (d > 0 ? -1 : points.length)) + d))); } }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--c1)" stopOpacity="0.26" /><stop offset="1" stopColor="var(--c1)" stopOpacity="0.02" /></linearGradient></defs>
      <Grid steps={steps} y={y} left={left} width={width} />
      <path d={`${path(points)}V${bottom}H${x(0)}Z`} fill={`url(#${id})`} />
      {at !== null && <line x1={x(at)} x2={x(at)} y1={14} y2={bottom} stroke="var(--dim)" />}
      {lines.map((l) => <path key={l.color} d={path(l.points)} fill="none" stroke={paint(l.color)} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />)}
      {lines.map((l) => { const i = at ?? points.length - 1; return <circle key={l.color} cx={x(i)} cy={y(l.points[i].value)} r={6} fill={paint(l.color)} stroke="var(--bg)" strokeWidth="3" />; })}
      {points.map((p, i) => (points.length - 1 - i) % every === 0 && <text key={i} x={x(i)} y={H - 6} textAnchor={i === points.length - 1 ? "end" : "middle"} dx={i === points.length - 1 ? 14 : 0}>{p.label}</text>)}
    </svg>
  );
}

/** One bar for each date. The parts always stay in the same order. */
function Stacked({ stack, width, tip }: { stack: Stack; width: number; tip: (t: Tip) => void }) {
  const totals = stack.labels.map((_, i) => stack.series.reduce((n, s) => n + s.values[i], 0));
  const steps = ticks(Math.max(...totals)), top = steps[steps.length - 1];
  const left = 30, bottom = H - 30, slot = (width - left) / totals.length, w = Math.min(34, slot * 0.62);
  const y = (v: number) => bottom - (v / top) * (bottom - 14);
  const every = Math.ceil(58 / slot);
  return (
    <svg className="plot" role="group" aria-label="Stacked bar chart">
      <Grid steps={steps} y={y} left={left} width={width} />
      {stack.labels.map((label, i) => {
        const cx = left + slot * (i + 0.5);
        const parts = stack.series.map((s, n) => ({ ...s, value: s.values[i], from: stack.series.slice(0, n).reduce((sum, x) => sum + x.values[i], 0) })).filter((p) => p.value);
        const on = () => tip({ x: cx, y: y(totals[i]), title: `From ${label}`, rows: parts.length ? parts.map((p) => ({ label: p.label, value: p.value, color: p.color })) : [{ label: "people", value: 0 }] });
        return <g key={label}>
          {parts.map((p, n) => {
            const low = y(p.from) - (n ? 2 : 0), high = y(p.from + p.value), r = n === parts.length - 1 ? Math.min(6, low - high) : 0;
            return <path key={p.label} d={`M${cx - w / 2} ${low}V${high + r}q0-${r} ${r}-${r}h${w - r * 2}q${r} 0 ${r} ${r}V${low}Z`} fill={paint(p.color)} />;
          })}
          <rect className="mark" x={cx - slot / 2} y={10} width={slot} height={bottom - 10} fill="transparent" tabIndex={0} aria-label={`From ${label}: ${parts.map((p) => `${p.label} ${p.value}`).join(", ") || "0"}`} onPointerEnter={on} onFocus={on} onBlur={() => tip(null)} />
          {(totals.length - 1 - i) % every === 0 && <text x={cx} y={H - 6} textAnchor="middle">{label}</text>}
        </g>;
      })}
      <line x1={left} x2={width} y1={bottom} y2={bottom} stroke="var(--dim)" />
    </svg>
  );
}

function Columns({ points, width, tip }: PlotProps) {
  const steps = ticks(Math.max(...points.map((p) => p.value))), top = steps[steps.length - 1];
  const narrow = width < 400 && points.length <= 6;
  const left = narrow ? 0 : 30, bottom = H - 44, slot = (width - left) / points.length, w = Math.min(44, slot * 0.6);
  const y = (v: number) => bottom - (v / top) * (bottom - 22);
  // Names go on two lines. Dates are thinned out when there is no room.
  const every = points.length > 6 ? Math.ceil(56 / slot) : 1;
  // On a phone the side numbers give their room to the names. Every bar shows its value.
  return (
    <svg className="plot" role="group" aria-label="Bar chart">
      {!narrow && <Grid steps={steps} y={y} left={left} width={width} />}
      {points.map((p, i) => {
        const cx = left + slot * (i + 0.5), h = bottom - y(p.value), r = Math.min(8, h), words = p.label.split(" ");
        const on = () => tip({ x: cx, y: y(p.value) - 12, title: p.label, rows: [{ value: p.value }] });
        return <g key={p.label}>
          <path d={h ? `M${cx - w / 2} ${bottom}V${bottom - h + r}q0-${r} ${r}-${r}h${w - r * 2}q${r} 0 ${r} ${r}V${bottom}Z` : ""} fill="var(--c1)" />
          <rect className="mark" x={cx - slot / 2} y={10} width={slot} height={bottom - 10} fill="transparent" tabIndex={0} aria-label={`${p.label}: ${p.value}`} onPointerEnter={on} onFocus={on} onBlur={() => tip(null)} />
          <text className="val" x={cx} y={y(p.value) - 7} textAnchor="middle" pointerEvents="none">{p.value}</text>
          {i % every === 0 && (points.length > 6 ? <text x={cx} y={bottom + 20} textAnchor="middle">{p.label}</text>
            : <text x={cx} y={bottom + 18} textAnchor="middle" style={narrow ? { fontSize: 12 } : undefined}><tspan x={cx}>{words[0]}</tspan><tspan x={cx} dy="17">{words.slice(1).join(" ")}</tspan></text>)}
        </g>;
      })}
      <line x1={left} x2={width} y1={bottom} y2={bottom} stroke="var(--dim)" />
    </svg>
  );
}

function Rows({ points, width, tip }: PlotProps) {
  const top = Math.max(...points.map((p) => p.value)), left = 112, row = Math.max(24, Math.min(48, H / points.length)), h = Math.min(24, row - 8);
  return (
    <svg className="plot" style={{ height: row * points.length }} role="group" aria-label="Bar chart">
      {points.map((p, i) => {
        const w = (p.value / top) * (width - left - 36), y = row * i + (row - h) / 2;
        const on = () => tip({ x: left + w / 2, y, title: p.label, rows: [{ value: p.value }] });
        return <g key={p.label}>
          <text x={left - 10} y={y + h / 2 + 5} textAnchor="end">{p.label}</text>
          {w > 0 && <path d={`M${left} ${y}h${Math.max(0, w - 4)}q4 0 4 4v${h - 8}q0 4-4 4H${left}Z`} fill="var(--c1)" />}
          <rect className="mark" x={left} y={row * i} width={width - left} height={row} fill="transparent" tabIndex={0} aria-label={`${p.label}: ${p.value}`} onPointerEnter={on} onFocus={on} onBlur={() => tip(null)} />
          <text className="val" x={left + w + 8} y={y + h / 2 + 5} pointerEvents="none">{p.value}</text>
        </g>;
      })}
      <line x1={left} x2={left} y1={0} y2={row * points.length} stroke="var(--dim)" />
    </svg>
  );
}
