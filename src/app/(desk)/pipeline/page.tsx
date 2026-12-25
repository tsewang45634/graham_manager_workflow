"use client";
import { useState } from "react";
import { BandTag } from "@/components/parts";
import { Head, useDesk } from "@/components/Shell";
import { byPriority, setStage, STAGES } from "@/lib/leads";
import { bandOf } from "@/lib/scoring";
import type { Stage } from "@/lib/types";

export default function Pipeline() {
  const { ws, edit, openLead } = useDesk();
  const [over, setOver] = useState<Stage | null>(null);

  function move(id: string, stage: Stage) {
    if (ws.leads.find((l) => l.id === id)?.stage === stage) return;
    // These two need one more answer, so the lead opens and asks for it.
    if (stage === "booked") return openLead(id, "book");
    if (stage === "lost") return openLead(id, "lost");
    edit((w) => { const l = w.leads.find((x) => x.id === id); if (l) setStage(l, stage); });
  }

  return <>
    <Head title="Move each lead to a sale" text="Drag a card to the next step. On a phone, use the list on the card." />
    <div className="board">{STAGES.map(({ id, label }) => {
      const own = ws.leads.filter((l) => l.stage === id).sort(byPriority);
      return (
        <section key={id} className={`lane${over === id ? " over" : ""}`} aria-label={label}
          onDragOver={(e) => { e.preventDefault(); if (over !== id) setOver(id); }}
          onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null); }}
          onDrop={(e) => { e.preventDefault(); setOver(null); move(e.dataTransfer.getData("text/plain"), id); }}>
          <h2>{label}<span>{own.length}</span></h2>
          {own.map((l) => (
            <div key={l.id} className="tile" draggable onDragStart={(e) => { e.dataTransfer.setData("text/plain", l.id); e.dataTransfer.effectAllowed = "move"; }} onDragEnd={() => setOver(null)}>
              <button type="button" onClick={() => openLead(l.id)}>{l.name}<BandTag band={bandOf(l)} /></button>
              <select aria-label={`Move ${l.name}`} value={l.stage} onChange={(e) => move(l.id, e.target.value as Stage)}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select>
            </div>
          ))}
        </section>
      );
    })}</div>
  </>;
}
