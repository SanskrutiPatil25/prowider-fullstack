import { db, isAdmin, locked } from "@/lib/db";
import { allocate } from "@/services/allocation";

export async function POST(req: Request) {
  if (!isAdmin(req)) return Response.json({ error: "Unauthorized" }, { status: 401 });
  const pending = await db.customerLead.findMany({ where: { status: "PENDING" }, orderBy: { createdAt: "asc" }, take: 50 });
  const results = [];
  for (const { id } of pending) results.push({ id, ...(await locked((tx) => allocate(tx, id))) });
  return Response.json({ results });
}
