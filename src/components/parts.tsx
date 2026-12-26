import Link from "next/link";
import { cap, dayLabel, nextSlots, timeLabel } from "@/lib/dates";
import { bandOf, EVENTS, scoreOf } from "@/lib/scoring";
import type { Band, Lead, Workspace } from "@/lib/types";
import { isLive } from "@/lib/offers";
import { Icon } from "./Icon";

export const BandTag = ({ band }: { band: Band }) => <span className={`tag ${band.toLowerCase()}`}>{band}</span>;

export function Meter({ lead }: { lead: Lead }) {
  const at = Math.min(scoreOf(lead), 100);
  return (
    <div className="meter" role="img" aria-label={`Score ${scoreOf(lead)}, ${bandOf(lead)}`}>
      <span className="cold">Cold</span><span className="warm">Warm</span><span className="hot">Hot</span>
      <i style={{ left: `calc(${at}% - ${at === 100 ? 5 : 0}px)` }} />
    </div>
  );
}

export const ScoreList = ({ lead }: { lead: Lead }) => (
  <ul className="list">
    {lead.events.map(({ type }) => {
      const { label, points } = EVENTS[type];
      return <li key={type}>{label}<b>{points > 0 ? "+" : "−"}{Math.abs(points)}</b></li>;
    })}
  </ul>
);

export const Slots = ({ onPick }: { onPick: (at: Date) => void }) => (
  <div className="slots">
    {nextSlots().map((at) => <button type="button" className="btn" key={+at} onClick={() => onPick(at)}>{cap(dayLabel(at))}<br />{timeLabel(at)}</button>)}
  </div>
);

/** Shows where the owner is in the first set up. */
export function Steps({ ws, at }: { ws: Workspace; at: "/setup" | "/offer" | "/marketing" | "/buyer" }) {
  const live = isLive(ws);
  const steps = [
    { href: "/setup", label: "Your business", done: live || ws.done?.setup },
    { href: "/offer", label: "Pick an offer", done: live || ws.done?.offer },
    { href: "/marketing", label: "Check the ads", done: live },
    { href: "/buyer", label: "Test it", done: false },
  ];
  return (
    <nav className="steps" aria-label="Set up steps">
      {steps.map((s, i) => (
        <Link key={s.href} href={s.href} className={s.done ? "done" : ""} aria-current={s.href === at ? "step" : undefined}><i>{s.done ? <Icon name="check" /> : i + 1}</i>{s.label}</Link>
      ))}
    </nav>
  );
}
