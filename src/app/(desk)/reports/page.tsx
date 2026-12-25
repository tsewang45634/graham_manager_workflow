"use client";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Head, useDesk } from "@/components/Shell";
import { report } from "@/lib/leads";

const rs = (n: number) => `Rs ${Math.round(n).toLocaleString("en-IN")}`;
const Bar = ({ label, value, max, note }: { label: string; value: number; max: number; note: string | number }) => (
  <div><span><b>{label}</b><span>{note}</span></span><i style={{ width: `${(value / max) * 100}%` }} /></div>
);

export default function Reports() {
  const { ws } = useDesk();
  const r = report(ws.leads);
  if (!r.total) return <><Head title="No results yet" text="Your numbers show here after the first lead." /><div className="next"><div><h2>Make your first lead</h2><p>Fill in the form as a buyer.</p></div><Link className="btn go big" href="/buyer">Try as a buyer<Icon name="next" /></Link></div></>;
  const most = Math.max(...r.sources.map((s) => s.leads));
  const { best, worst } = r;
  return <>
    <Head title={best ? `${best.label}s work best for you` : "How your leads are doing"} text={best && worst ? `One visit from there costs ${rs(best.perVisit!)}. One visit from ${worst.label} costs ${rs(worst.perVisit!)}. Ad costs are samples.` : "Ad costs are samples."} />
    <div className="kpi">
      <div className="card"><b>{r.total}</b>people asked</div><div className="card hot"><b>{r.hot}</b>are Hot now</div>
      <div className="card"><b>{r.booked}</b>booked a visit</div><div className="card ok"><b>{r.won}</b>bought or rented</div>
    </div>
    <div className="two">
      <div className="card stack"><h2>Where people come from</h2><div className="bars">{r.sources.map((s) => <Bar key={s.id} label={s.label} value={s.leads} max={most} note={`${s.leads} ${s.leads === 1 ? "person" : "people"}, ${s.perLead ? `${rs(s.perLead)} each` : "no ad cost"}`} />)}</div></div>
      <div className="card stack"><h2>From lead to customer</h2><div className="bars"><Bar label="Asked" value={r.total} max={r.total} note={r.total} /><Bar label="Replied or clicked" value={r.engaged} max={r.total} note={r.engaged} /><Bar label="Booked a visit" value={r.booked} max={r.total} note={r.booked} /><Bar label="Bought or rented" value={r.won} max={r.total} note={r.won} /></div></div>
      {best && worst && <div className="card stack"><h2>The AI’s advice</h2><p>Move some budget from {worst.label} to {best.label}s, and test it for two weeks. You decide before anything changes.</p><div className="row"><Link className="btn go" href="/marketing"><Icon name="ads" />Open my ads</Link></div></div>}
      {r.lost > 0 && <div className="card stack"><h2>Why {r.lost} did not buy</h2><ul className="list">{r.reasons.map((x) => <li key={x.reason}>{x.reason}<b>{x.count}</b></li>)}</ul></div>}
    </div>
  </>;
}
