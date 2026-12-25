"use client";
import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/Icon";
import { LeadActions } from "@/components/LeadActions";
import { LeadViews } from "@/components/LeadViews";
import { Head, useDesk } from "@/components/Shell";
import { agoLabel, dayLabel, timeLabel } from "@/lib/dates";
import { advice, byPriority, SOURCES, sourceLabel, toCsv } from "@/lib/leads";
import { bandOf, has, isOpen, scoreOf } from "@/lib/scoring";
import type { Band, Lead } from "@/lib/types";

const VIEWS = { open: "Open", won: "Customers", lost: "Lost" } as const;
const GROUPS: { band: Band; text: string }[] = [{ band: "Hot", text: "Call these people first" }, { band: "Warm", text: "We send them messages" }, { band: "Cold", text: "One message every month" }];

export default function Leads() {
  const { ws, openLead } = useDesk();
  const [view, setView] = useState<keyof typeof VIEWS>("open");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const found = ws.leads.filter((l) => (view === "open" ? isOpen(l) : l.stage === view) && (!source || l.source === source) && l.name.toLowerCase().includes(search.trim().toLowerCase())).sort(byPriority);

  function download() {
    // The BOM makes Excel read Nepali names correctly.
    const url = URL.createObjectURL(new Blob(["\ufeff" + toCsv(ws.leads)], { type: "text/csv" }));
    Object.assign(document.createElement("a"), { href: url, download: `${ws.slug}-leads.csv` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const person = (l: Lead) => {
    const act = isOpen(l) && (bandOf(l) === "Hot" || has(l, "replied"));
    return (
      <article className="person" key={l.id}>
        <div>
          <h3>{l.name}</h3>
          <p>{l.want === "Buy" ? "Wants to buy" : "Wants to rent"}, {l.bedrooms}-bedroom. <span className="dim">{sourceLabel(l.source)}, {agoLabel(l.createdAt)}. Score {scoreOf(l)}</span></p>
          <p className="do">{l.visit ? <><Icon name="calendar" />Visit {dayLabel(l.visit.at)}, {timeLabel(l.visit.at)}</> : advice(l)}</p>
        </div>
        <div className="row">
          {act && <LeadActions lead={l} />}
          {act && !l.visit && <button type="button" className="btn" onClick={() => openLead(l.id, "book")}><Icon name="calendar" />Book visit</button>}
          <button type="button" className="btn plain" aria-label={`Open ${l.name}`} onClick={() => openLead(l.id)}><Icon name="info" />Open</button>
        </div>
      </article>
    );
  };

  if (!ws.leads.length) return <><Head title="No leads yet" text="A lead is a person who asked about your apartments." /><div className="next"><div><h2>Make your first lead</h2><p>Fill in the form as a buyer and see it arrive here.</p></div><Link className="btn go big" href="/buyer">Try as a buyer<Icon name="next" /></Link></div></>;
  return <>
    <Head title="Your leads" text="People who asked about your apartments."><LeadViews at="/leads" /></Head>
    <div className="card stack" style={{ marginBottom: 24 }}>
      <div className="pair">
        <label>Find a person<input id="search" type="search" placeholder="Type a name" value={search} onChange={(e) => setSearch(e.target.value)} /></label>
        <label>Where they came from<select id="source" value={source} onChange={(e) => setSource(e.target.value)}><option value="">Everywhere</option>{SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
      </div>
      <div className="row">{(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((v) => <button type="button" className="btn" key={v} aria-pressed={view === v} onClick={() => setView(v)}>{VIEWS[v]}</button>)}<button type="button" className="btn plain" onClick={download}><Icon name="download" />Download for Excel</button></div>
    </div>
    {!found.length && <p className="card">No one here. Clear the name, or choose “Everywhere”.</p>}
    {found.length > 0 && (view !== "open" ? found.map(person) : GROUPS.map(({ band, text }) => {
      const own = found.filter((l) => bandOf(l) === band);
      if (!own.length) return null;
      const title = <><h2>{band}: {own.length}</h2><span>{text}</span></>;
      // Cold leads need no work, so they stay closed until someone looks for them.
      return band === "Cold"
        ? <details className="group" key={band} open={!!(search || source)}><summary className="cold">{title}<Icon name="down" /></summary>{own.map(person)}</details>
        : <section className="group" key={band}><header className={band.toLowerCase()}>{title}</header>{own.map(person)}</section>;
    }))}
  </>;
}
