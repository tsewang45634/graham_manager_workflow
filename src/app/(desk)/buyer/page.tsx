"use client";
import Link from "next/link";
import { useState } from "react";
import { BuyerFlow } from "@/components/BuyerFlow";
import { Icon } from "@/components/Icon";
import { BandTag, Meter, ScoreList, Steps } from "@/components/parts";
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
  const booked = !!lead && has(lead, "booked");
  const todo = [
    { text: "Press “See prices”", done: seen },
    { text: "Send the form", done: !!lead },
    { text: "Choose a time to visit", done: booked },
  ];
  return <>
    <Steps ws={ws} at="/buyer" />
    <Head title="Try it as a buyer" text="Use the phone below like a customer. Watch the score go up." />
    {!isLive(ws) && <p className="card" style={{ marginBottom: 20 }}>You are testing. Buyers cannot open your page until you approve your ads.</p>}
    <div className="two">
      <div className="stack">
        {!booked && <div className="card first"><h2>Do this on the phone</h2><ol className="todo">{todo.map((t, i) => <li key={t.text} className={t.done ? "done" : ""}><i>{t.done ? <Icon name="check" /> : i + 1}</i>{t.text}</li>)}</ol></div>}
        <div className="phone"><div className="scr">
          <BuyerFlow key={round} ws={ws} start={round ? undefined : SAMPLE} onPrices={() => setSeen(true)} onLead={(l, known) => {
            setLeadId(l.id);
            toast(known ? "This number is already in your list, so we updated it." : `New lead: ${l.name}. Score ${scoreOf(l)}, ${bandOf(l)}.`);
          }} />
        </div></div>
      </div>
      <div className="stack">
        <div className="card stack">
          <h2>What you see</h2>
          {lead ? <><div className="row between"><span className="big-n">{scoreOf(lead)}</span><BandTag band={bandOf(lead)} /></div><Meter lead={lead} /><ScoreList lead={lead} /></>
            : <p>{seen ? "Someone looked at the prices. We count it when they send the form." : "No one yet. The lead shows here when you send the form."}</p>}
        </div>
        {booked ? <div className="next"><div><h2>They booked a visit!</h2><p>Your team knows, and we send the reminders.</p></div><div className="row"><Link className="btn go" href="/leads">See my leads<Icon name="next" /></Link><button type="button" className="btn" onClick={() => { setRound(round + 1); setLeadId(null); setSeen(false); }}><Icon name="again" />Try again</button></div></div>
          : <div className="card"><h2>What the colours mean</h2><ul className="list"><li>Call them now<BandTag band="Hot" /></li><li>We send messages for you<BandTag band="Warm" /></li><li>One message every month<BandTag band="Cold" /></li></ul></div>}
      </div>
    </div>
  </>;
}
