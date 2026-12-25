"use client";
import { useEffect, useRef, useState } from "react";
import { agoLabel, dayLabel, timeLabel } from "@/lib/dates";
import { fillTemplate, followUpPlan, LOST_REASONS, ONBOARDING, setStage, sourceLabel } from "@/lib/leads";
import { bandOf, isOpen, scoreOf } from "@/lib/scoring";
import type { Lead } from "@/lib/types";
import { BandTag, Meter, ScoreList, Slots } from "./parts";
import { useDesk } from "./Shell";

export type LeadMode = "view" | "book" | "lost";

export function LeadDialog({ lead, start, onClose }: { lead: Lead; start: LeadMode; onClose: () => void }) {
  const { ws, edit, toast } = useDesk();
  const [mode, setMode] = useState(start);
  const [note, setNote] = useState("");
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (!box.current?.open) box.current?.showModal(); }, []);

  const change = (fn: (l: Lead) => void) => edit((w) => { const l = w.leads.find((x) => x.id === lead.id); if (l) fn(l); });
  const addNote = (text: string) => change((l) => {
    l.notes.push({ at: new Date().toISOString(), text });
    if (l.stage === "new") l.stage = "contacted";
  });
  const open = isOpen(lead);
  const plan = followUpPlan(lead, ws.followUps);
  const words = { name: lead.name.split(" ")[0], area: ws.business.area, business: ws.business.name };

  return (
    <dialog ref={box} onClose={onClose} onClick={(e) => e.target === e.currentTarget && box.current?.close()} aria-label={`Details of ${lead.name}`}>
      <div className="dlg">
        <div className="row" style={{ justifyContent: "space-between", flexWrap: "nowrap", alignItems: "start" }}>
          <div>
            <h1 style={{ fontSize: 30 }}>{lead.name}</h1>
            <p className="dim">{lead.want}, {lead.bedrooms}-bedroom. {sourceLabel(lead.source)}, {agoLabel(lead.createdAt)}. {lead.phone}</p>
          </div>
          <button type="button" onClick={() => box.current?.close()}>Close</button>
        </div>
        <div className="two">
          <div className="stackv">
            <div className="row">
              <span className="big">{scoreOf(lead)}</span><BandTag band={bandOf(lead)} />
              {!open && <span className={`tag ${lead.stage === "won" ? "ok" : "cold"}`}>{lead.stage === "won" ? "Won" : "Lost"}</span>}
            </div>
            <Meter lead={lead} />
            <h2>Why this score</h2>
            <ScoreList lead={lead} />
          </div>
          <div className="stackv">
            {mode === "lost" && <>
              <h2>Why did we lose them?</h2>
              <div className="row">{LOST_REASONS.map((reason) => (
                <button type="button" key={reason} onClick={() => { change((l) => setStage(l, "lost", { reason })); setMode("view"); toast("Saved. They move to monthly messages."); }}>{reason}</button>
              ))}</div>
            </>}
            {mode === "book" && <>
              <h2>Pick a visit time</h2>
              <Slots onPick={(visitAt) => { change((l) => setStage(l, "booked", { visitAt })); setMode("view"); toast("Visit booked. In the real product, the buyer gets a WhatsApp message."); }} />
            </>}
            {mode === "view" && (open ? <>
              <h2>What to do</h2>
              <div className="row">
                <button type="button" className="go" onClick={() => addNote("Called them")}>Log a call</button>
                <button type="button" onClick={() => setMode("book")}>{lead.visit ? "Change the time" : "Book a visit"}</button>
                <button type="button" onClick={() => { change((l) => setStage(l, "won")); toast("Won. Now welcome the new customer."); }}>Won</button>
                <button type="button" onClick={() => setMode("lost")}>Lost</button>
              </div>
            </> : <div className="row"><button type="button" onClick={() => change((l) => setStage(l, "contacted"))}>Open this lead again</button></div>)}

            {lead.stage === "won" && <>
              <h2>Welcome the new customer</h2>
              {ONBOARDING.map((step, i) => (
                <label key={step} className="check" style={{ fontSize: 17, alignItems: "center", minHeight: 32 }}>
                  <input type="checkbox" id={`step-${i}`} checked={lead.onboarding[i]} onChange={(e) => { const on = e.target.checked; change((l) => { l.onboarding[i] = on; }); }} />{step}
                </label>
              ))}
            </>}

            <h2>Messages</h2>
            <ul className="notes">
              <li><b>Instant reply</b><br />Thank you, with a booking link</li>
              {plan.status === "running"
                ? plan.steps.map(({ rule, at, sent }) => <li key={rule.id}><b>{rule.label}, {sent ? "sent" : dayLabel(at)}</b><br />{fillTemplate(rule.text, words)}</li>)
                : <li><b>{plan.status === "failed" ? "Message failed" : "Automatic follow-up stopped"}</b><br />{plan.why}</li>}
              {lead.visit && <li><b>Visit {dayLabel(lead.visit.at)}, {timeLabel(lead.visit.at)}</b><br />Reminders 24 hours and 1 hour before</li>}
              {lead.notes.map((n, i) => <li key={i}><b>{n.text}</b><br />{agoLabel(n.at)}, {timeLabel(n.at)}</li>)}
            </ul>
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (note.trim()) { addNote(note.trim()); setNote(""); } }}>
              <input id="note" aria-label="Write a note" placeholder="Write a note" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} style={{ flex: "1 1 160px" }} />
              <button>Save note</button>
            </form>
          </div>
        </div>
      </div>
    </dialog>
  );
}
