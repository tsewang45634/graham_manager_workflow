"use client";
import { Head, useDesk } from "@/components/Shell";
import { report } from "@/lib/leads";

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;
const Bar = ({ label, value, max, note }: { label: string; value: number; max: number; note: string | number }) => (
  <div><span><b>{label}</b><span>{note}</span></span><i style={{ width: `${(value / max) * 100}%` }} /></div>
);

export default function Reports() {
  const { ws } = useDesk();
  const r = report(ws.leads);
  if (!r.total) return <><Head title="No results yet" text="Your numbers appear here after the first lead." /><p className="zone">Open Buyer’s phone and fill in the form to add one.</p></>;
  const most = Math.max(...r.sources.map((s) => s.leads));
  const { best, worst } = r;
  return <>
    <Head title={best ? `${best.label}s bring the cheapest visits` : "How your leads are doing"} text={best && worst ? `Each booked visit from there costs ${rs(best.perVisit!)}. From ${worst.label} it costs ${rs(worst.perVisit!)}. Ad costs are sample figures.` : "Ad costs are sample figures."} />
    <div className="kpi">
      <div><b>{r.total}</b>leads</div><div className="hot"><b>{r.hot}</b>hot leads now</div>
      <div><b>{Math.round((r.booked / r.total) * 100)}%</b>booked a visit</div><div className="ok"><b>{r.won}</b>new customers</div>
    </div>
    <div className="two">
      <div className="stackv"><h2>Where leads come from</h2><div className="bars">{r.sources.map((s) => <Bar key={s.id} label={s.label} value={s.leads} max={most} note={`${s.leads} lead${s.leads === 1 ? "" : "s"}, ${s.perLead ? `${rs(s.perLead)} each` : "no ad cost"}`} />)}</div></div>
      <div className="stackv"><h2>From lead to customer</h2><div className="bars"><Bar label="Leads" value={r.total} max={r.total} note={r.total} /><Bar label="Replied or clicked" value={r.engaged} max={r.total} note={r.engaged} /><Bar label="Booked a visit" value={r.booked} max={r.total} note={r.booked} /><Bar label="Became customers" value={r.won} max={r.total} note={r.won} /></div></div>
      {best && worst && <div className="zone stackv"><h2>The AI’s advice</h2><p>Move some budget from {worst.label} to {best.label}s, and test it for two weeks. You decide before anything changes.</p></div>}
      {r.lost > 0 && <div className="stackv"><h2>Why we lost {r.lost}</h2><ul className="ev">{r.reasons.map((x) => <li key={x.reason}>{x.reason}<b>{x.count}</b></li>)}</ul></div>}
    </div>
  </>;
}
