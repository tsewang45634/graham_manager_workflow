"use client";
import { useState } from "react";
import { Head, useDesk } from "@/components/Shell";
import { agoLabel, dayLabel, timeLabel } from "@/lib/dates";
import { byPriority, SOURCES, sourceLabel, toCsv } from "@/lib/leads";
import { bandOf, has, isOpen, scoreOf } from "@/lib/scoring";
import type { Lead } from "@/lib/types";

const VIEWS = { open: "Open", won: "Won", lost: "Lost" } as const;

function nextStep(l: Lead) {
  if (l.stage === "won") return `${l.onboarding.filter(Boolean).length} of ${l.onboarding.length} welcome steps done`;
  if (l.stage === "lost") return `Lost: ${l.lostReason?.toLowerCase()}`;
  if (l.visit) return `Visit ${dayLabel(l.visit.at)}, ${timeLabel(l.visit.at)}`;
  if (bandOf(l) === "Hot") return "Call now";
  if (has(l, "bounced")) return "Check the contact details";
  if (has(l, "replied")) return "Answer their reply";
  return bandOf(l) === "Cold" ? "Monthly messages" : "Automatic follow-up";
}

export default function Leads() {
  const { ws, openLead } = useDesk();
  const [view, setView] = useState<keyof typeof VIEWS>("open");
  const [search, setSearch] = useState("");
  const [source, setSource] = useState("");
  const found = ws.leads.filter((l) => (view === "open" ? isOpen(l) : l.stage === view) && (!source || l.source === source) && l.name.toLowerCase().includes(search.trim().toLowerCase())).sort(byPriority);

  function download() {
    // The BOM makes Excel read Nepali names correctly.
    const url = URL.createObjectURL(new Blob(["\ufeff" + toCsv(ws.leads)], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${ws.slug}-leads.csv` });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const card = (l: Lead) => (
    <button type="button" key={l.id} className="lead" onClick={() => openLead(l.id)}>
      <b>{l.name}</b><span className="n">{scoreOf(l)}</span><span>{l.want}, {l.bedrooms}-bedroom</span><span className="dim">{sourceLabel(l.source)}, {agoLabel(l.createdAt)}</span><span style={{ fontWeight: 700 }}>{nextStep(l)}</span>
    </button>
  );

  return <>
    <Head title="Call the hot leads first" text="Press a name to see why they got their score.">{ws.leads.length > 0 && <button type="button" onClick={download}>Download for Excel</button>}</Head>
    <div className="row" style={{ marginBottom: 20 }}>
      <input id="search" type="search" aria-label="Search by name" placeholder="Search by name" value={search} onChange={(e) => setSearch(e.target.value)} style={{ flex: "1 1 180px" }} />
      <select id="source" aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)} style={{ flex: "1 1 160px" }}><option value="">All sources</option>{SOURCES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
      {(Object.keys(VIEWS) as (keyof typeof VIEWS)[]).map((v) => <button type="button" key={v} aria-pressed={view === v} onClick={() => setView(v)}>{VIEWS[v]}</button>)}
    </div>
    {!found.length ? <p className="zone">{ws.leads.length ? "No leads here. Clear the search or choose another source." : "No leads yet. Open Buyer’s phone and fill in the form to add the first one."}</p>
      : view !== "open" ? <div className="cols">{found.map(card)}</div>
      : <div className="cols">{(["Hot", "Warm", "Cold"] as const).map((band) => { const own = found.filter((l) => bandOf(l) === band); return <section className="col" key={band}><h2 className={band.toLowerCase()}>{band}<span>{own.length}</span></h2>{own.length ? own.map(card) : <p className="dim">None right now.</p>}</section>; })}</div>}
  </>;
}
