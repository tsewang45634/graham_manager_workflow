"use client";
import { addNote, fillTemplate, realPhone } from "@/lib/leads";
import type { Lead } from "@/lib/types";
import { Icon } from "./Icon";
import { useDesk } from "./Shell";

/** Call and WhatsApp open the real apps. The person still presses send. */
export function LeadActions({ lead }: { lead: Lead }) {
  const { ws, edit, toast } = useDesk();
  const phone = realPhone(lead);
  const text = fillTemplate(ws.instant[ws.lang], { name: lead.name.split(" ")[0], area: ws.business.area, business: ws.business.name });

  function log(what: string) {
    edit((w) => { const l = w.leads.find((x) => x.id === lead.id); if (l) addNote(l, what); });
    if (!phone) toast(`${lead.name} is a sample person, so nothing opens. We saved it in the notes.`);
  }
  const wa = `https://wa.me/977${phone}?text=${encodeURIComponent(text)}`;
  return <>
    {phone ? <a className="btn go" href={`tel:+977${phone}`} onClick={() => log("Called them")}><Icon name="call" />Call</a>
      : <button type="button" className="btn go" onClick={() => log("Called them")}><Icon name="call" />Call</button>}
    {phone ? <a className="btn" href={wa} target="_blank" rel="noopener" onClick={() => log("Opened WhatsApp")}><Icon name="message" />WhatsApp</a>
      : <button type="button" className="btn" onClick={() => log("Opened WhatsApp")}><Icon name="message" />WhatsApp</button>}
  </>;
}
