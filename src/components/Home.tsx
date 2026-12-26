"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { agoLabel, cap, dayLabel, timeLabel } from "@/lib/dates";
import { downloadLeads } from "@/lib/download";
import { latestActivity } from "@/lib/leads";
import { nextSetupStep } from "@/lib/offers";
import { bandOf, EVENTS, isOpen } from "@/lib/scoring";
import type { ChartType, GroupBy, Metric, Widget, Workspace } from "@/lib/types";
import { CHARTS, DEFAULT_WIDGETS, explain, fitWidget, groupsFor, METRICS, RANGES, type Range } from "@/lib/widgets";
import { Chart } from "./Chart";
import { Icon } from "./Icon";
import { useDesk } from "./Shell";

function nextTask(ws: Workspace) {
  const call = ws.leads.filter((l) => isOpen(l) && bandOf(l) === "Hot" && !l.visit).length;
  return {
    setup: { title: "Tell us about your business", text: "Step 1 of 3. It takes about two minutes.", href: "/setup", button: "Start" },
    offer: { title: "Pick your offer", text: "Step 2 of 3. The AI has three ideas for you.", href: "/offer", button: "See the ideas" },
    marketing: { title: "Check your ads", text: "Step 3 of 3. Approve the page, the ad and the reel.", href: "/marketing", button: "Check my ads" },
    live: call ? { title: `Call ${call} ${call === 1 ? "person" : "people"} now`, text: "They are Hot. That means they are most likely to say yes.", href: "/leads", button: "See who to call" }
      : { title: "Test your page", text: "Pretend you are a customer and see what happens.", href: "/buyer", button: "Test it" },
  }[nextSetupStep(ws)];
}

/** Where the arrow on a card takes the owner. */
const OPENS: Record<Metric, { href: string; label: string }> = {
  leads: { href: "/leads", label: "See all people" }, hot: { href: "/leads", label: "See who to call" }, booked: { href: "/visits", label: "See my visits" },
  won: { href: "/pipeline", label: "See each step" }, lost: { href: "/reports", label: "See why" },
};

/** What just happened and what comes next. */
function Side({ ws }: { ws: Workspace }) {
  const { openLead, toast } = useDesk();
  const latest = latestActivity(ws.leads, 6);
  const visits = ws.leads.flatMap((lead) => (lead.visit ? [{ lead, at: lead.visit.at }] : [])).sort((a, b) => +new Date(a.at) - +new Date(b.at)).slice(0, 3);
  return (
    <aside className="side" aria-label="Latest">
      <section className="card">
        <header><h2>What just happened</h2><Link className="open" href="/leads" aria-label="See all people" title="See all people"><Icon name="arrow" /></Link></header>
        {latest.length ? <ul className="feed">{latest.map(({ lead, event }) => {
          const { label, points } = EVENTS[event.type];
          return <li key={lead.id}><button type="button" onClick={() => openLead(lead.id)}><i className={bandOf(lead).toLowerCase()}>{lead.name[0]}</i><span><b>{lead.name}</b><small>{label}, {agoLabel(event.at)}</small></span><em className={points > 0 ? "plus" : "minus"}>{points > 0 ? "+" : "−"}{Math.abs(points)}</em></button></li>;
        })}</ul> : <p className="dim">Nothing yet. New people will show here.</p>}
      </section>
      <section className="card">
        <header><h2>Next visits</h2><Link className="open" href="/visits" aria-label="See my visits" title="See my visits"><Icon name="arrow" /></Link></header>
        {visits.length ? <ul className="feed">{visits.map(({ lead, at }) => (
          <li key={lead.id}><button type="button" onClick={() => openLead(lead.id)}><i className="when"><Icon name="calendar" /></i><span><b>{lead.name}</b><small>{cap(dayLabel(at))}, {timeLabel(at)}</small></span></button></li>
        ))}</ul> : <p className="dim">No visits booked yet.</p>}
      </section>
      <section className="card stack">
        <h2>Download your list</h2><p className="dim">Open the list in Excel or Google Sheets.</p>
        <button type="button" className="btn" disabled={!ws.leads.length} onClick={() => { downloadLeads(ws); toast("Your list is downloaded."); }}><Icon name="download" />Download</button>
      </section>
    </aside>
  );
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

  const start = () => setDraft(saved);
  const stop = () => { setDraft(null); setPicked(null); };
  const save = () => { edit((w) => { w.widgets = widgets; }); stop(); toast("Your cards are saved."); };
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
    {!editing && <section className="next" aria-label="Do this next"><div><p>Do this next</p><h2>{task.title}</h2><p>{task.text}</p></div><Link className="btn big" href={task.href}>{task.button}<Icon name="next" /></Link></section>}

    <div className="bar">
      {editing ? <h2>Press a card to change it</h2> : <nav className="quick" aria-label="Quick buttons">
        <Link className="btn" href="/leads"><Icon name="people" />People</Link><Link className="btn" href="/visits"><Icon name="calendar" />My visits</Link>
        <Link className="btn" href="/marketing"><Icon name="ads" />My ads</Link><Link className="btn" href="/buyer"><Icon name="phone" />Test my page</Link>
      </nav>}
      <label><span className="hidden">Dates</span><select id="range" value={range} onChange={(e) => setRange(Number(e.target.value) as Range)}>{RANGES.map((r) => <option key={r} value={r}>Last {r} days</option>)}</select></label>
      {editing ? <>
        <button type="button" className="btn" onClick={add}><Icon name="plus" />Add a chart</button>
        <button type="button" className="btn" onClick={() => { setDraft(DEFAULT_WIDGETS); setPicked(null); }}><Icon name="again" />Standard cards</button>
        <button type="button" className="btn" onClick={stop}>Cancel</button>
        <button type="button" className="btn go" onClick={save}><Icon name="check" />Save changes</button>
      </> : <button type="button" className="btn" onClick={start}><Icon name="edit" />Change my cards</button>}
    </div>

    <div className={`dash${widget ? " editing" : editing ? " alone" : ""}`}>
      <div className="wall" ref={wall}><div className="grid">
        {widgets.map((w) => (
          <section key={w.id} className={`widget${w.type === "number" ? "" : w.wide ? " chart wide" : " chart"}${editing ? " can" : ""}${widget?.id === w.id ? " on" : ""}`} aria-label={w.title} onClick={editing ? () => setPicked(w.id) : undefined}>
            <header><h2>{w.title}</h2>{editing
              ? <button type="button" className="open" title="Change this card" aria-label={`Change ${w.title}`} onClick={(e) => { e.stopPropagation(); setPicked(w.id); }}><Icon name="edit" /></button>
              : <Link className="open" href={OPENS[w.metric].href} title={OPENS[w.metric].label} aria-label={`${w.title}: ${OPENS[w.metric].label}`}><Icon name="arrow" /></Link>}</header>
            {w.type !== "number" && <p className="say">{explain(ws.leads, w, range)}</p>}
            <Chart key={w.type} widget={w} leads={ws.leads} range={range} />
          </section>
        ))}
      </div>{!widgets.length && <p className="card">No charts here. Press “{editing ? "Add a chart" : "Change my cards"}”.</p>}</div>

      {!editing && <Side ws={ws} />}
      {widget && <aside className="panel" aria-label="Change this card">
        <header><h2>Change this card</h2><button type="button" className="btn plain" style={{ borderColor: "transparent" }} onClick={() => setPicked(null)}><Icon name="close" />Close</button></header>
        <div className="stack">
          <fieldset><legend>How should it look?</legend><div className="types">{CHARTS.map((c) => <button type="button" className="btn" key={c.id} aria-pressed={widget.type === c.id} onClick={() => change({ type: c.id as ChartType })}><Icon name={c.id} />{c.label}</button>)}</div></fieldset>
          <label>Title<input id="widget-title" maxLength={50} value={widget.title} onChange={(e) => change({ title: e.target.value })} /></label>
          <label>What to count<select id="widget-metric" value={widget.metric} onChange={(e) => change({ metric: e.target.value as Metric })}>{METRICS.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>
          {widget.type !== "number" && <label>Show it by<select id="widget-by" value={widget.by} onChange={(e) => change({ by: e.target.value as GroupBy })}>{groupsFor(widget.type).map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select></label>}
          {widget.type === "line" && <label>Compare with<select id="widget-vs" value={widget.vs ?? ""} onChange={(e) => change({ vs: (e.target.value || undefined) as Metric | undefined })}><option value="">Nothing</option>{METRICS.filter((m) => m.id !== widget.metric).map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select></label>}
          {widget.type !== "number" && <label className="check"><input id="widget-wide" type="checkbox" checked={!!widget.wide} onChange={(e) => change({ wide: e.target.checked })} />Make this card wide</label>}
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
