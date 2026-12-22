import "dotenv/config";
import { db } from "../lib/db";
async function main() {
  for (const id of [1, 2, 3])
    await db.service.upsert({ where: { id }, update: {}, create: { id, name: `Service ${id}` } });
  for (let id = 1; id <= 8; id++) {
    await db.provider.upsert({ where: { id }, update: {}, create: { id, name: `Provider ${id}` } });
    await db.providerService.createMany({
      data: [{ providerId: id, serviceId: id <= 4 ? 1 : 2 }, { providerId: id, serviceId: 3 }],
      skipDuplicates: true,
    });
  }
}
main().finally(() => db.$disconnect());
