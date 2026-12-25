const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const daysBetween = (from: Date, to: Date) => Math.round((+midnight(to) - +midnight(from)) / 86_400_000);

export function dayLabel(value: string | Date, now = new Date()) {
  const d = new Date(value);
  const n = daysBetween(now, d);
  if (n === 0) return "today";
  if (n === 1) return "tomorrow";
  if (n === -1) return "yesterday";
  return d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);
export const timeLabel = (value: string | Date) => new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).replace("AM", "am").replace("PM", "pm");
export function agoLabel(value: string, now = new Date()) {
  const n = daysBetween(new Date(value), now);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
}
/** Two visit times a day for the next four days. */
export const nextSlots = (now = new Date()) =>
  [1, 2, 3, 4].flatMap((d) => [11, 15].map((h) => new Date(now.getFullYear(), now.getMonth(), now.getDate() + d, h)));
