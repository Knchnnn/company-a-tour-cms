const MAP: Record<string, string> = {
  PUBLISHED: "pill-ok", SCHEDULED: "", DRAFT: "pill-grey", ARCHIVED: "pill-grey",
  NEW: "pill-warn", ASSIGNED: "", CONTACTED: "", QUOTED: "", WON: "pill-ok", LOST: "pill-grey",
};
export default function StatusPill({ status }: { status: string }) {
  return <span className={`pill ${MAP[status] ?? ""}`}>{status.charAt(0) + status.slice(1).toLowerCase()}</span>;
}
