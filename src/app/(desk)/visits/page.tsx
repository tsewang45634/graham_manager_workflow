"use client";
import Link from "next/link";
import { Icon } from "@/components/Icon";
import { Head, useDesk } from "@/components/Shell";
import { cap, dayLabel, timeLabel } from "@/lib/dates";
import { addNote, markMissed } from "@/lib/leads";
import type { Lead } from "@/lib/types";

export default function Visits() {
  const { ws, edit, toast, openLead } = useDesk();
  const visits = ws.leads.flatMap((l) => (l.visit ? [{ lead: l, visit: l.visit }] : [])).sort((a, b) => +new Date(a.visit.at) - +new Date(b.visit.at));
  const change = (id: string, fn: (l: Lead) => void) => edit((w) => { const l = w.leads.find((x) => x.id === id); if (l) fn(l); });
  return <>
    <Head title={`${visits.length} visit${visits.length === 1 ? "" : "s"} booked`} text="We remind each person 24 hours and 1 hour before. After the visit, press what happened." />
    {!visits.length && <div className="next"><div><h2>No visits yet</h2><p>Call a lead and book a time.</p></div><Link className="btn go big" href="/leads">See my leads<Icon name="next" /></Link></div>}
    {visits.map(({ lead, visit }) => (
      <article className="person" key={lead.id}>
        <div>
          <p className="do"><Icon name="calendar" /><time dateTime={visit.at}>{cap(dayLabel(visit.at))}, {timeLabel(visit.at)}</time></p>
          <h3>{lead.name}</h3>
          <p>{lead.want === "Buy" ? "Wants to buy" : "Wants to rent"}, {lead.bedrooms}-bedroom. {visit.missed && <b>Missed the last visit, so this is a new time.</b>}</p>
        </div>
        <div className="row">
          <button type="button" className="btn go" onClick={() => { change(lead.id, (l) => addNote(l, "Came to the visit")); openLead(lead.id); }}><Icon name="check" />They came</button>
          <button type="button" className="btn" onClick={() => { change(lead.id, (l) => { markMissed(l); addNote(l, "Missed the visit. A new time was offered"); }); toast(`${lead.name} has a new time, 2 days later.`); }}><Icon name="close" />Did not come</button>
          <button type="button" className="btn plain" onClick={() => openLead(lead.id, "book")}>Change time</button>
        </div>
      </article>
    ))}
  </>;
}
