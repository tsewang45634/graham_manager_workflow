"use client";
import { useEffect, useRef, useState } from "react";
import type { Widget } from "@/lib/types";
import { METRICS, ticks, widgetData, type Point, type Range } from "@/lib/widgets";
import type { Lead } from "@/lib/types";

type Tip = { x: number; y: number; point: Point } | null;
type PlotProps = { points: Point[]; width: number; tip: (t: Tip) => void };
const fill = (p: Point) => `var(--c${p.color})`;
const H = 240;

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

  if (widget.type === "number") return <div className="body"><p className="figure">{total.toLocaleString("en-IN")}</p></div>;
  const metric = METRICS.find((m) => m.id === widget.metric)!.label;
  const table = (
    <table>
      <thead><tr><th>{widget.by === "time" ? "From this date" : "Group"}</th><th>{metric}</th></tr></thead>
      <tbody>{points.map((p) => <tr key={p.label}><td>{p.label}</td><td>{p.value}</td></tr>)}</tbody>
    </table>
  );
  if (widget.type === "table") return <div className="body" style={{ alignItems: "start" }}>{table}</div>;
  if (!total) return <div className="body"><p className="dim" style={{ textAlign: "center" }}>Nothing to show for these dates.</p></div>;

  const props = { points, width, tip: setTip };
  return (
    <div className="body">
      <div ref={box} style={{ position: "relative" }} onPointerLeave={() => setTip(null)}>
        {widget.type === "donut" ? <Donut points={points} total={total} />
          : width > 0 && (widget.type === "line" ? <Line {...props} /> : widget.type === "bar" ? <Columns {...props} /> : <Rows {...props} />)}
        {tip && <div className="tip" style={{ left: Math.min(Math.max(tip.x, 60), width - 60), top: tip.y }}><b>{tip.point.value}</b> {tip.point.label}</div>}
      </div>
      <div className="hidden">{table}</div>
    </div>
  );
}

/** Every value is written in the list, so the colours never have to be told apart. */
function Donut({ points, total }: { points: Point[]; total: number }) {
  const shown = points.filter((p) => p.value);
  const R = 66, around = 2 * Math.PI * R, gap = shown.length > 1 ? 2 : 0;
  const starts = shown.map((_, i) => shown.slice(0, i).reduce((n, p) => n + p.value, 0));
  return (
    <div className="donut">
      <svg viewBox="0 0 172 172" role="img" aria-label={`Total ${total}`}>
        <g transform="rotate(-90 86 86)" fill="none" strokeWidth="20">
          {shown.map((p, i) => <circle key={p.label} className="mark" cx="86" cy="86" r={R} stroke={fill(p)} strokeDasharray={`${Math.max(1, (p.value / total) * around - gap)} ${around}`} strokeDashoffset={-(starts[i] / total) * around}><title>{`${p.label}: ${p.value}`}</title></circle>)}
        </g>
        <text x="86" y="96" textAnchor="middle" fontSize="30" fontWeight="600" fill="var(--ink)">{total}</text>
      </svg>
      <ul className="legend">{points.map((p) => <li key={p.label}><i style={{ background: fill(p) }} />{p.label}<b>{p.value}</b></li>)}</ul>
    </div>
  );
}

function Grid({ steps, y, left, width }: { steps: number[]; y: (v: number) => number; left: number; width: number }) {
  return <>{steps.map((v) => <g key={v}><line x1={left} x2={width} y1={y(v)} y2={y(v)} stroke="var(--grid)" /><text x={left - 8} y={y(v) + 5} textAnchor="end">{v}</text></g>)}</>;
}

function Line({ points, width, tip }: PlotProps) {
  const [at, setAt] = useState<number | null>(null);
  const steps = ticks(Math.max(...points.map((p) => p.value))), top = steps[steps.length - 1];
  const left = 30, right = width - 16, bottom = H - 30;
  const x = (i: number) => left + 10 + (i / (points.length - 1)) * (right - left - 10);
  const y = (v: number) => bottom - (v / top) * (bottom - 14);
  const every = Math.ceil(points.length / Math.max(2, Math.floor((right - left) / 72)));
  const show = (i: number | null) => { setAt(i); tip(i === null ? null : { x: x(i), y: y(points[i].value), point: { ...points[i], label: `from ${points[i].label}` } }); };
  return (
    <svg className="plot" role="group" aria-label="Line chart. Use the left and right arrow keys to read each value." tabIndex={0}
      onPointerMove={(e) => { const px = e.clientX - e.currentTarget.getBoundingClientRect().left; show(Math.min(points.length - 1, Math.max(0, Math.round(((px - left - 10) / (right - left - 10)) * (points.length - 1))))); }}
      onPointerLeave={() => show(null)} onBlur={() => show(null)}
      onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); show(Math.min(points.length - 1, Math.max(0, (at ?? (d > 0 ? -1 : points.length)) + d))); } }}>
      <Grid steps={steps} y={y} left={left} width={width} />
      {at !== null && <line x1={x(at)} x2={x(at)} y1={14} y2={bottom} stroke="var(--dim)" />}
      <polyline points={points.map((p, i) => `${x(i)},${y(p.value)}`).join(" ")} fill="none" stroke="var(--c1)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => <circle key={i} cx={x(i)} cy={y(p.value)} r={at === i ? 6 : 4} fill="var(--c1)" stroke="var(--bg)" strokeWidth="2" />)}
      {points.map((p, i) => (points.length - 1 - i) % every === 0 && <text key={i} x={x(i)} y={H - 6} textAnchor={i === points.length - 1 ? "end" : "middle"} dx={i === points.length - 1 ? 14 : 0}>{p.label}</text>)}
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
        const cx = left + slot * (i + 0.5), h = bottom - y(p.value), words = p.label.split(" ");
        const on = () => tip({ x: cx, y: y(p.value) - 12, point: p });
        return <g key={p.label}>
          <path d={h ? `M${cx - w / 2} ${bottom}V${bottom - h + 4}q0-4 4-4h${w - 8}q4 0 4 4V${bottom}Z` : ""} fill="var(--c1)" />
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
        const on = () => tip({ x: left + w / 2, y, point: p });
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
