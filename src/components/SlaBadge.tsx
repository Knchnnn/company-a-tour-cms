import { slaState } from "@/lib/sla";

export default function SlaBadge({ e }: { e: { dueAt: Date; firstResponseAt: Date | null; status: string } }) {
  const { state, minutes } = slaState(e);
  const m = Math.abs(minutes);
  const human = m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`;
  if (state === "MET") return <span className="pill pill-ok">Replied in time</span>;
  if (state === "LATE") return <span className="pill pill-grey">Replied late</span>;
  if (state === "CLOSED") return <span className="pill pill-grey">Closed</span>;
  if (state === "OVERDUE") return <span className="pill pill-bad">Overdue {human}</span>;
  if (state === "DUE_SOON") return <span className="pill pill-warn">Due in {human}</span>;
  return <span className="pill">Due in {human}</span>;
}
