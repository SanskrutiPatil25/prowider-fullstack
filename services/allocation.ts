import { Prisma } from "@prisma/client";
import { period } from "@/lib/db";
import { choose } from "./rotation";

/** Call only inside locked(). Assigns exactly 3 providers, or none. */
export async function allocate(tx: Prisma.TransactionClient, leadId: string) {
  const lead = await tx.customerLead.findUniqueOrThrow({ where: { id: leadId }, include: { service: true } });
  if (lead.status === "ALLOCATED") return { status: "ALLOCATED" as const };

  const month = period();
  const providers = await tx.provider.findMany({ include: { quotas: { where: { period: month } } } });
  const eligible = new Set(
    providers.filter((p) => p.active && (p.quotas[0]?.used ?? 0) < (p.quotas[0]?.limit ?? 10)).map((p) => p.id),
  );
  const { must, picked, blocked, ok } = choose(lead.serviceId, eligible, lead.service.lastRotation);

  if (!ok) {
    const reason = blocked.length
      ? `Mandatory provider(s) ${blocked.join(", ")} inactive or out of quota`
      : "Not enough eligible providers in rotation pool";
    await tx.allocationLog.create({ data: { leadId, success: false, reason } });
    return { status: "PENDING" as const, reason };
  }

  const ids = [...must, ...picked];
  for (const providerId of ids) {
    await tx.providerMonthlyQuota.upsert({
      where: { providerId_period: { providerId, period: month } },
      create: { providerId, period: month, used: 1 },
      update: { used: { increment: 1 } },
    });
  }
  await tx.leadAssignment.createMany({ data: ids.map((providerId) => ({ leadId, providerId })) });
  await tx.notification.createMany({ data: ids.map((providerId) => ({ leadId, providerId })) });
  await tx.service.update({ where: { id: lead.serviceId }, data: { lastRotation: picked[picked.length - 1] } });
  await tx.customerLead.update({ where: { id: leadId }, data: { status: "ALLOCATED" } });
  await tx.allocationLog.create({ data: { leadId, success: true } });
  return { status: "ALLOCATED" as const, providers: ids };
}
