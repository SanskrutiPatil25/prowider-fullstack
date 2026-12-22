import { createHmac, randomInt, randomUUID } from "crypto";
import { db, isAdmin, locked, period } from "@/lib/db";
import { allocate } from "@/services/allocation";
import { deliver } from "@/services/notify";
import { POST as webhook } from "../webhook/payment-success/route";

export async function POST(req: Request) {
  if (!isAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const { action, count = 1, providerId = 1 } = await req.json();
  const send = async (body: string, sig?: string) => {
    const signature = sig ?? createHmac("sha256", process.env.WEBHOOK_SECRET!).update(body).digest("hex");
    const r = await webhook(new Request(req.url, { method: "POST", body, headers: { "x-signature": signature } }));
    return { code: r.status, ...(await r.json()) };
  };
  if (action === "generate") {
    const n = Math.min(20, Math.max(1, Number(count)));
    return Response.json(await Promise.all(Array.from({ length: n }, () => locked(async (tx) => {
      const lead = await tx.customerLead.create({ data: { name: "Test User", city: "Pune", description: "Generated test lead",
        mobile: `9${randomInt(1e8, 1e9)}`, serviceId: randomInt(1, 4) } });
      return { service: lead.serviceId, ...(await allocate(tx, lead.id)) };
    }))));
  }
  if (["success", "failed", "duplicate", "invalid"].includes(action)) {
    const payment = await db.payment.create({ data: { providerId: Number(providerId) } });
    const body = JSON.stringify({ eventId: randomUUID(), paymentId: payment.id, status: action === "failed" ? "failed" : "success" });
    if (action === "invalid") return Response.json(await send(body, "bad"));
    const first = await send(body);
    return Response.json(action === "duplicate" ? [first, await send(body)] : first);
  }
  if (action === "quotas") return Response.json(await db.providerMonthlyQuota.findMany({ where: { period: period() }, orderBy: { providerId: "asc" } }));
  if (action === "pending") return Response.json(await db.customerLead.findMany({ where: { status: "PENDING" }, include: { attempts: { orderBy: { createdAt: "desc" }, take: 1 } }, take: 50 }));
  if (action === "toggle") {
    const p = await locked(async (tx) => {
      const c = await tx.provider.findUniqueOrThrow({ where: { id: Number(providerId) } });
      return tx.provider.update({ where: { id: c.id }, data: { active: !c.active } });
    });
    return Response.json(p);
  }
  if (action === "notify" || action === "notifyFail") return Response.json(await deliver(action === "notifyFail"));
  return Response.json({ error: "Unknown action" }, { status: 400 });
}
