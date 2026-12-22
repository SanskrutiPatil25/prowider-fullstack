import { z } from "zod";
import { isDuplicate, locked } from "@/lib/db";
import { deliver } from "@/services/notify";
import { allocate } from "@/services/allocation";

const Lead = z.object({
  name: z.string().trim().min(2).max(100),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a 10-digit Indian mobile number"),
  city: z.string().trim().min(2).max(100),
  serviceId: z.coerce.number().int().min(1).max(3),
  description: z.string().trim().min(5).max(2000),
});

export async function POST(req: Request) {
  const parsed = Lead.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: parsed.error.flatten() }, { status: 400 });
  try {
    const result = await locked(async (tx) => {
      const lead = await tx.customerLead.create({ data: parsed.data });
      return { leadId: lead.id, ...(await allocate(tx, lead.id)) };
    });
    // Delivery failure must never undo the saved lead.
    await deliver().catch(console.error);
    return Response.json(result, { status: 201 });
  } catch (e) {
    if (isDuplicate(e)) return Response.json({ error: "You already enquired for this service" }, { status: 409 });
    console.error(e);
    return Response.json({ error: "Could not save enquiry" }, { status: 500 });
  }
}
