import { db, period } from "@/lib/db";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const u = new URL(req.url).searchParams;
  const q = u.get("q") ?? "", service = Number(u.get("service")) || undefined;
  const page = Math.max(1, Math.floor(Number(u.get("page")) || 1));
  const where = { lead: { serviceId: service, OR: ["name", "mobile", "city", "description"].map((f) => ({ [f]: { contains: q, mode: "insensitive" as const } })) } };
  const providers = await db.provider.findMany({
    orderBy: { id: "asc" },
    include: {
      services: { orderBy: { serviceId: "asc" } }, quotas: { where: { period: period() } }, _count: { select: { assignments: true } },
      assignments: { where, include: { lead: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * 5, take: 6 },
    },
  });
  return Response.json({ providers: providers.map((p) => ({
    id: p.id, name: p.name, active: p.active, services: p.services.map((s) => s.serviceId),
    quota: p.quotas[0]?.limit ?? 10, remaining: (p.quotas[0]?.limit ?? 10) - (p.quotas[0]?.used ?? 0), total: p._count.assignments,
    hasMore: p.assignments.length > 5, leads: p.assignments.slice(0, 5).map((a) => a.lead),
  })) });
}
