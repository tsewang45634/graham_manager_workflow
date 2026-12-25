"use client";
import { Head, useDesk } from "@/components/Shell";
import { cap, dayLabel, timeLabel } from "@/lib/dates";
import { markMissed } from "@/lib/leads";

export default function Visits() {
  const { ws, edit, toast, openLead } = useDesk();
  const visits = ws.leads.flatMap((l) => (l.visit ? [{ lead: l, visit: l.visit }] : [])).sort((a, b) => +new Date(a.visit.at) - +new Date(b.visit.at));
  return <>
    <Head title={`${visits.length} visit${visits.length === 1 ? "" : "s"} booked`} text="Reminders go out by themselves, 24 hours and 1 hour before." />
    {!visits.length && <p className="zone">No visits yet. Book one from a lead, or as the buyer on the phone.</p>}
    {visits.map(({ lead, visit }) => (
      <div className="visit" key={lead.id}>
        <time dateTime={visit.at}>{cap(dayLabel(visit.at))}<br />{timeLabel(visit.at)}</time>
        <div><h2>{lead.name}</h2><p>{lead.want}, {lead.bedrooms}-bedroom. {visit.missed ? "They did not come last time, so this new time was offered." : "Confirmed on WhatsApp."}</p></div>
        <div className="row">
          <button type="button" onClick={() => { edit((w) => { w.leads.find((l) => l.id === lead.id)?.notes.push({ at: new Date().toISOString(), text: "Came to the visit" }); }); openLead(lead.id); }}>They came</button>
          <button type="button" onClick={() => { edit((w) => { const l = w.leads.find((x) => x.id === lead.id); if (l) { markMissed(l); l.notes.push({ at: new Date().toISOString(), text: "Missed the visit. A new time was offered" }); } }); toast(`New time offered to ${lead.name}.`); }}>Did not come</button>
        </div>
      </div>
    ))}
  </>;
}
