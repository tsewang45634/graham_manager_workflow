import Link from "next/link";
import { Icon } from "./Icon";

/** Two ways to look at the same leads. */
export const LeadViews = ({ at }: { at: "/leads" | "/pipeline" }) => (
  <nav className="row" aria-label="How to show people">
    <Link className={`btn${at === "/leads" ? " go" : ""}`} href="/leads" aria-current={at === "/leads" ? "page" : undefined}><Icon name="people" />Who to call</Link>
    <Link className={`btn${at === "/pipeline" ? " go" : ""}`} href="/pipeline" aria-current={at === "/pipeline" ? "page" : undefined}><Icon name="next" />Step by step</Link>
  </nav>
);
