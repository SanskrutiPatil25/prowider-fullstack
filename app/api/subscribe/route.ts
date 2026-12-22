import { z } from "zod";
import { db, isAdmin } from "@/lib/db";

export async function POST(req: Request) {
  if (!isAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const body = z.object({ providerId: z.number().int().min(1).max(8) }).safeParse(await req.json().catch(() => null));
  if (!body.success) return Response.json({ error: "providerId must be 1-8" }, { status: 400 });
  const payment = await db.payment.create({ data: body.data });
  return Response.json({ paymentId: payment.id, status: payment.status }, { status: 201 });
}
