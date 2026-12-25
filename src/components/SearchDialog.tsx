"use client";
import Link from "next/link";
import { useState } from "react";
import type { Workspace } from "@/lib/types";
import { Icon, type IconName } from "./Icon";
import { BandTag } from "./parts";
import { bandOf } from "@/lib/scoring";

interface Props { ws: Workspace; pages: { href: string; label: string; icon: IconName }[]; onLead: (id: string) => void; onClose: () => void }

export function SearchBox({ ws, pages, onLead, onClose }: Props) {
  const [text, setText] = useState("");
  const q = text.trim().toLowerCase();
  const people = q ? ws.leads.filter((l) => l.name.toLowerCase().includes(q) || l.phone.includes(q)).slice(0, 6) : [];
  const places = pages.filter((p) => p.label.toLowerCase().includes(q));
  return (
    <div className="stack">
      <div className="row between"><h2>Find a person or a page</h2><button type="button" className="btn" onClick={onClose}><Icon name="close" />Close</button></div>
      <input id="find" type="search" autoFocus aria-label="Type a name" placeholder="Type a name" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="results">
        {people.map((l) => <button type="button" className="btn" key={l.id} onClick={() => { onClose(); onLead(l.id); }}><Icon name="people" />{l.name}<BandTag band={bandOf(l)} /></button>)}
        {places.map((p) => <Link className="btn" key={p.href} href={p.href} onClick={onClose}><Icon name={p.icon} />{p.label}</Link>)}
        {!people.length && !places.length && <p className="dim">Nothing found. Try another name.</p>}
      </div>
    </div>
  );
}
