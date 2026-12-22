import { createHmac, timingSafeEqual } from "crypto";
import { z } from "zod";
import { isDuplicate, locked, period } from "@/lib/db";

const Event = z.object({ eventId: z.string().min(1), paymentId: z.string().min(1), status: z.enum(["success", "failed"]) });

export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Webhook not configured" }, { status: 500 });
  const raw = await req.text();
  const expected = Buffer.from(createHmac("sha256", secret).update(raw).digest("hex"));
  const given = Buffer.from(req.headers.get("x-signature") ?? "");
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return Response.json({ error: "Invalid signature" }, { status: 401 });

  let json: unknown;
  try { json = JSON.parse(raw); } catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = Event.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid event" }, { status: 400 });
  const { eventId, paymentId, status } = parsed.data;

  try {
    const result = await locked(async (tx) => {
      const payment = await tx.payment.findUnique({ where: { id: paymentId } });
      if (!payment) return null;
      await tx.paymentEvent.create({ data: { eventId, paymentId, status } });
      // A paid payment is final, so a second event ID cannot reset quota again.
      if (payment.status === "SUCCEEDED") return "already-processed";
      await tx.payment.update({ where: { id: paymentId }, data: { status: status === "success" ? "SUCCEEDED" : "FAILED" } });
      if (status === "failed") return "failed-recorded";
      const { providerId } = payment;
      await tx.subscription.upsert({
        where: { providerId },
        create: { providerId, activatedAt: new Date() },
        update: { activatedAt: new Date() },
      });
      await tx.providerMonthlyQuota.upsert({
        where: { providerId_period: { providerId, period: period() } },
        create: { providerId, period: period() },
        update: { limit: 10 },
      });
      return "activated";
    });
    return result ? Response.json({ result }) : Response.json({ error: "Unknown payment" }, { status: 404 });
  } catch (e) {
    if (isDuplicate(e)) return Response.json({ result: "duplicate-ignored" });
    console.error(e);
    return Response.json({ error: "Processing failed" }, { status: 500 });
  }
}
