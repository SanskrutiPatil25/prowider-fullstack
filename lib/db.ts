import { PrismaPg } from "@prisma/adapter-pg";
import { Prisma, PrismaClient } from "@prisma/client";
const make = () => new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });
const g = globalThis as unknown as { prisma?: PrismaClient };
export const db = g.prisma ?? (g.prisma = make());

/** One global lock serialises every quota change: no races, no deadlocks. */
export function locked<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>) {
  return db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(1001)`;
    return fn(tx);
  }, { maxWait: 30000, timeout: 30000 });
}
/** Calendar month in IST, e.g. "2026-12". */
export const period = () => new Date(Date.now() + 19800000).toISOString().slice(0, 7);
export const isDuplicate = (e: unknown) =>
  e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002";
export const isAdmin = (req: Request) =>
  !!process.env.ADMIN_SECRET && req.headers.get("x-admin-secret") === process.env.ADMIN_SECRET;
