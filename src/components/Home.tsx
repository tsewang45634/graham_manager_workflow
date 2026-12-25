"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { nextSetupStep } from "@/lib/offers";
import { bandOf, isOpen } from "@/lib/scoring";
import type { ChartType, GroupBy, Metric, Widget, Workspace } from "@/lib/types";
import { CHARTS, DEFAULT_WIDGETS, fitWidget, groupsFor, METRICS, RANGES, type Range } from "@/lib/widgets";
import { Chart } from "./Chart";
import { Icon } from "./Icon";
import { useDesk } from "./Shell";

function nextTask(ws: Workspace) {
  const call = ws.leads.filter((l) => isOpen(l) && bandOf(l) === "Hot" && !l.visit).length;
  return {
    setup: { title: "Tell us about your business", text: "Step 1 of 3. It takes about two minutes.", href: "/setup", button: "Start" },
    offer: { title: "Pick your offer", text: "Step 2 of 3. The AI has three ideas for you.", href: "/offer", button: "See the ideas" },
    marketing: { title: "Check your ads", text: "Step 3 of 3. Approve the page, the ad and the reel.", href: "/marketing", button: "Check my ads" },
    live: call ? { title: `Call ${call} ${call === 1 ? "person" : "people"} now`, text: "They are Hot, so they are most likely to buy.", href: "/leads", button: "See who to call" }
      : { title: "Try your page as a buyer", text: "Fill in the form and see the lead arrive.", href: "/buyer", button: "Try it" },
  }[nextSetupStep(ws)];
}

export function Home() {
  const { ws, edit, toast } = useDesk();
  const saved = ws.widgets ?? DEFAULT_WIDGETS;
  const [range, setRange] = useState<Range>(30);
  /** Changes stay here until the owner presses Save changes. */
  const [draft, setDraft] = useState<Widget[] | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const editing = draft !== null;
  const widgets = draft ?? saved;
  const widget = editing ? widgets.find((w) => w.id === picked) : undefined;
  const task = nextTask(ws);

  const wall = useRef<HTMLDivElement>(null);
  // The cards move when the panel opens, so bring the chosen one back into view.
  useEffect(() => { if (picked) wall.current?.querySelector(".widget.on")?.scrollIntoView({ block: "center" }); }, [picked]);

  const start = (id: string | null) => { setDraft((d) => d ?? saved); setPicked(id); };
  const stop = () => { setDraft(null); setPicked(null); };
  const save = () => { edit((w) => { w.widgets = widgets; }); stop(); toast("Your dashboard is saved."); };
  const change = (part: Partial<Widget>) => setDraft(widgets.map((w) => (w.id === picked ? fitWidget({ ...w, ...part }) : w)));
  function add() {
    const id = crypto.randomUUID();
    setDraft([...widgets, { id, type: "bar", title: "New chart", metric: "leads", by: "source" }]);
    setPicked(id);
  }
  function move(by: -1 | 1) {
    const from = widgets.findIndex((w) => w.id === picked), to = from + by;
    if (to < 0 || to >= widgets.length) return;
    const next = [...widgets];
    [next[from], next[to]] = [next[to], next[from]];
    setDraft(next);
  }

  return <>
    <div className="bar">
      <div><h1>{editing ? "Change your dashboard" : "Dashboard"}</h1>{editing && <p className="dim">Press a card to change it.</p>}</div>
      <label><span className="hidden">Dates</span><select id="range" value={range} onChange={(e) => setRange(Number(e.target.value) as Range)}>{RANGES.map((r) => <option key={r} value={r}>Last {r} days</option>)}</select></label>
      {editing ? <>
        <button type="button" className="btn" onClick={add}><Icon name="plus" />Add a chart</button>
        <button type="button" className="btn" onClick={stop}>Cancel</button>
        <button type="button" className="btn go" onClick={save}><Icon name="check" />Save changes</button>
      </> : <button type="button" className="btn" onClick={() => start(null)}><Icon name="edit" />Change dashboard</button>}
    </div>

    {!editing && <>
      <section className="next" aria-label="Do this next"><div><p><b>Do this next</b></p><h2>{task.title}</h2><p>{task.text}</p></div><Link className="btn go big" href={task.href}>{task.button}<Icon name="next" /></Link></section>
      <div className="quick">
        <Link className="btn" href="/leads"><Icon name="people" />See my leads</Link><Link className="btn" href="/visits"><Icon name="calendar" />See my visits</Link>
        <Link className="btn" href="/marketing"><Icon name="ads" />Change my ads</Link><Link className="btn" href="/buyer"><Icon name="phone" />Try as a buyer</Link>
      </div>
    </>}

    <div className={`dash${widget ? " editing" : ""}`}>
      <div className="wall" ref={wall}><div className="grid">
        {widgets.map((w) => (
          <section key={w.id} className={`widget${w.type === "number" ? "" : " chart"}${widget?.id === w.id ? " on" : ""}`} aria-label={w.title} onClick={editing ? () => setPicked(w.id) : undefined}>
            <header><h2>{w.title}</h2><button type="button" title="Change this card" aria-label={`Change ${w.title}`} onClick={(e) => { e.stopPropagation(); start(w.id); }}><Icon name="edit" /></button></header>
            <Chart key={w.type} widget={w} leads={ws.leads} range={range} />
          </section>
        ))}
      </div>{!widgets.length && <p className="card">No charts here. Press “{editing ? "Add a chart" : "Change dashboard"}”.</p>}</div>

      {widget && <aside className="panel" aria-label="Change this card">
        <header><h2>Change this card</h2><button type="button" className="btn plain" style={{ borderColor: "transparent" }} onClick={() => setPicked(null)}><Icon name="close" />Close</button></header>
        <div className="stack">
          <fieldset><legend>How should it look?</legend><div className="types">{CHARTS.map((c) => <button type="button" className="btn" key={c.id} aria-pressed={widget.type === c.id} onClick={() => change({ type: c.id as ChartType })}><Icon name={c.id} />{c.label}</button>)}</div></fieldset>
          <label>Title<input id="widget-title" maxLength={50} value={widget.title} onChange={(e) => change({ title: e.target.value })} /></label>
          <label>What to count<select id="widget-metric" value={widget.metric} onChange={(e) => change({ metric: e.target.value as Metric })}>{METRICS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
          {widget.type !== "number" && <label>Split it by<select id="widget-by" value={widget.by} onChange={(e) => change({ by: e.target.value as GroupBy })}>{groupsFor(widget.type).map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select></label>}
          <div className="pair" style={{ gridTemplateColumns: "1fr 1fr", gap: 10 }}>
            <button type="button" className="btn" disabled={widgets[0].id === widget.id} onClick={() => move(-1)}><Icon name="back" />Move back</button>
            <button type="button" className="btn" disabled={widgets[widgets.length - 1].id === widget.id} onClick={() => move(1)}>Move on<Icon name="next" /></button>
          </div>
          <button type="button" className="btn" onClick={() => { setDraft(widgets.filter((w) => w.id !== picked)); setPicked(null); }}><Icon name="trash" />Remove this card</button>
        </div>
        <footer><button type="button" className="btn go big" onClick={save}><Icon name="check" />Save changes</button></footer>
      </aside>}
    </div>
  </>;
}
