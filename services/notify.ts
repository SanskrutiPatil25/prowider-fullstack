import { db } from "@/lib/db";
/** Simulated adapter: nothing is emailed. SENT means "written to the server log". */
export async function deliver(fail = false) {
  const rows = await db.notification.findMany({ where: { status: { not: "SENT" } }, take: 200 });
  for (const n of rows) {
    if (!fail) console.log(`[SIMULATED notification] lead ${n.leadId} -> provider ${n.providerId}`);
    await db.notification.update({ where: { id: n.id }, data: fail ? { status: "FAILED", error: "Simulated delivery failure" } : { status: "SENT", error: null } });
  }
  return { processed: rows.length, outcome: fail ? "FAILED" : "SENT (simulated)" };
}
