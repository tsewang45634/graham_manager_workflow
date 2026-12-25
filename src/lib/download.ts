import { toCsv } from "./leads";
import type { Workspace } from "./types";

export function downloadLeads(ws: Workspace) {
  // The BOM makes Excel read Nepali names correctly.
  const url = URL.createObjectURL(new Blob(["\ufeff" + toCsv(ws.leads)], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: `${ws.slug}-leads.csv` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
