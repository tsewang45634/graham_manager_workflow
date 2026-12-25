"use client";
import Link from "next/link";
import { useState } from "react";
import { BuyerFlow } from "@/components/BuyerFlow";
import { BandTag, Meter, ScoreList } from "@/components/parts";
import { Head, useDesk } from "@/components/Shell";
import type { FormInput } from "@/lib/leads";
import { isLive } from "@/lib/offers";
import { bandOf, has, scoreOf } from "@/lib/scoring";

const SAMPLE: FormInput = { name: "Aarati Shrestha", phone: "9800000000", want: "Buy", when: "soon", agree: true };

export default function BuyerPage() {
  const { ws, toast } = useDesk();
  const [round, setRound] = useState(0);
  const [leadId, setLeadId] = useState<string | null>(null);
  const [seen, setSeen] = useState(false);
  const lead = ws.leads.find((l) => l.id === leadId);
  const booked = lead && has(lead, "booked");
  return <>
    <Head title="Now you are the buyer" text="Fill in the form on the phone. Watch the score change after every step.">{lead && <Link className="linkbtn go" href="/leads">See this lead in your list</Link>}</Head>
    {!isLive(ws) && <p className="note">This is a preview. The page goes live after you approve all three pieces in Marketing.</p>}
    <div className="two">
      <div className="phone"><div className="scr">
        <BuyerFlow key={round} ws={ws} start={round ? undefined : SAMPLE} onPrices={() => setSeen(true)} onLead={(l, known) => {
          setLeadId(l.id);
          toast(known ? "This number is already in your list, so we updated it." : `New lead: ${l.name}. Score ${scoreOf(l)}, ${bandOf(l)}.`);
        }} />
      </div></div>
      <div className="stackv">
        <div className="zone stackv">
          <h2>What Grahak Manager sees</h2>
          {lead ? <><div className="row" style={{ justifyContent: "space-between" }}><span className="big">{scoreOf(lead)}</span><BandTag band={bandOf(lead)} /></div><Meter lead={lead} /><ScoreList lead={lead} /></>
            : <><p className="big dim">0</p><p>No lead yet. {seen ? "Someone looked at the prices. We count it once they fill in the form." : "Press the button on the phone to start."}</p></>}
        </div>
        {booked ? <><h2>What happens now</h2><ul className="ev"><li>Your team gets a Hot lead alert</li><li>Reminder to the buyer 24 hours before</li><li>Reminder to the buyer 1 hour before</li><li>If they do not come, a new time is offered</li></ul></>
          : <><h2>How the score works</h2><ul className="ev"><li>Call at once, 50 or more<BandTag band="Hot" /></li><li>Automatic follow-up, 21 to 49<BandTag band="Warm" /></li><li>Monthly messages, 0 to 20<BandTag band="Cold" /></li></ul><p className="dim">A booked visit is always Hot.</p></>}
        {lead && <div className="row"><button type="button" onClick={() => { setRound(round + 1); setLeadId(null); setSeen(false); }}>Try as another buyer</button></div>}
      </div>
    </div>
  </>;
}
