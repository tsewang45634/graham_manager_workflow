export type Lang = "en" | "ne";
export type Band = "Hot" | "Warm" | "Cold";
export type Stage = "new" | "contacted" | "booked" | "won" | "lost";
export type EventType =
  | "form" | "match" | "opened" | "replied" | "prices" | "clicked" | "booked" | "silent" | "bounced";
export type Source = "facebook" | "instagram" | "google" | "referral" | "direct";
export type Want = "Buy" | "Rent";
export type Piece = "page" | "ad" | "reel";
export type Field = "head" | "sub" | "cta" | "ad" | "r0" | "r1" | "r2" | "r3";

export interface LeadEvent { type: EventType; at: string }
export interface Visit { at: string; missed: boolean }
export interface Note { at: string; text: string }

export interface Lead {
  id: string;
  name: string;
  phone: string;
  want: Want;
  bedrooms: number;
  source: Source;
  createdAt: string;
  stage: Stage;
  events: LeadEvent[];
  visit: Visit | null;
  lostReason: string | null;
  onboarding: boolean[];
  notes: Note[];
  /** A made-up person to try the app with. */
  sample?: boolean;
}

export interface Business { name: string; about: string; area: string; buy: string; rent: string }

export interface FollowUp { id: string; label: string; day: number; on: boolean; text: string }

export type ChartType = "number" | "donut" | "line" | "stack" | "bar" | "hbar" | "table";
export type Metric = "leads" | "hot" | "booked" | "won" | "lost";
export type GroupBy = "source" | "band" | "stage" | "want" | "time";
/** One card on the dashboard. */
export interface Widget {
  id: string; type: ChartType; title: string; metric: Metric; by: GroupBy;
  /** A second line to compare with. */
  vs?: Metric;
  /** Takes the full width of the dashboard. */
  wide?: boolean;
}

/** One business. Leads and settings never leave their workspace. */
export interface Workspace {
  id: string;
  slug: string;
  business: Business;
  features: number[];
  lang: Lang;
  offer: number;
  /** Steps the owner has finished. Missing in data saved by the first version. */
  done?: { setup?: boolean; offer?: boolean };
  approved: Record<Piece, boolean>;
  /** The owner's own wording, keyed by offer, field and language. */
  edits: Record<string, string>;
  instant: Record<Lang, string>;
  followUps: FollowUp[];
  /** The owner's own dashboard. Missing until they change it. */
  widgets?: Widget[];
  leads: Lead[];
}

/** What the screens work with. The businesses come from the database. The rest stays in this browser. */
export interface AppState {
  user: { id: string; name: string; email: string };
  currentId: string;
  /** Pages where the owner opened or closed the help. Other pages use the default. */
  help: Record<string, boolean>;
  workspaces: Workspace[];
}
