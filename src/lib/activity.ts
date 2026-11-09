import { db } from "./db";

type Actor = { id?: string | null; name: string } | null;

export async function logActivity(actor: Actor, action: string, entityType: string, entityId: string, summary: string) {
  try {
    await db.activityLog.create({
      data: { actorId: actor?.id || null, actorName: actor?.name ?? "System", action, entityType, entityId, summary: summary.slice(0, 300) },
    });
  } catch (e) {
    console.error("[activity]", e); // never block the real action because logging failed
  }
}
