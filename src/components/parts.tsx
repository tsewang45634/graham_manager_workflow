import { bandOf, EVENTS, scoreOf } from "@/lib/scoring";
import { cap, dayLabel, nextSlots, timeLabel } from "@/lib/dates";
import type { Band, Lead } from "@/lib/types";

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
  <ul className="ev">
    {lead.events.map(({ type }) => {
      const { label, points } = EVENTS[type];
      return <li key={type}>{label}<b>{points > 0 ? "+" : "−"}{Math.abs(points)}</b></li>;
    })}
  </ul>
);

export const Slots = ({ onPick }: { onPick: (at: Date) => void }) => (
  <div className="slots">
    {nextSlots().map((at) => <button type="button" key={+at} onClick={() => onPick(at)}>{cap(dayLabel(at))}<br />{timeLabel(at)}</button>)}
  </div>
);
