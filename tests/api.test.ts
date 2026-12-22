// DESTRUCTIVE: wipes leads and payments. Use a test database, with the app running.
import test, { after } from "node:test";
import assert from "node:assert/strict";
import { db } from "../lib/db";
const url = process.env.BASE_URL ?? "http://localhost:3000";
after(() => db.$disconnect());
const post = async (path: string, body: object, headers: Record<string, string> = {}) => {
  const r = await fetch(url + path, { method: "POST", headers, body: JSON.stringify(body) });
  return { code: r.status, body: await r.json() };
};
const admin = (body: object) => post("/api/test", body, { "x-admin-secret": process.env.ADMIN_SECRET! });
const lead = (mobile: string, serviceId: number) => post("/api/leads", { name: "Tester", city: "Pune", description: "Need help", mobile, serviceId });
async function reset() {
  for (const t of [db.paymentEvent, db.payment, db.subscription, db.notification, db.allocationLog, db.leadAssignment, db.customerLead, db.providerMonthlyQuota]) await (t as typeof db.payment).deleteMany();
  await db.service.updateMany({ data: { lastRotation: 0 } });
  await db.provider.updateMany({ data: { active: true } });
}
async function invariants() {
  for (const l of await db.customerLead.findMany({ include: { assignments: true } })) assert.equal(l.assignments.length, l.status === "ALLOCATED" ? 3 : 0);
  for (const q of await db.providerMonthlyQuota.findMany()) assert.ok(q.used <= 10);
}
test("services, mandatory providers, duplicates", async () => {
  await reset();
  for (const [s, must] of [[1, [1]], [2, [5]], [3, [1, 4]]] as [number, number[]][]) {
    const r = await lead("9999999999", s);
    assert.equal(r.code, 201); assert.equal(r.body.providers.length, 3);
    for (const id of must) assert.ok(r.body.providers.includes(id));
  }
  assert.equal((await lead("9999999999", 1)).code, 409);
});
for (const n of [10, 20]) test(`${n} simultaneous`, async () => {
  await reset();
  const rs = await Promise.all(Array.from({ length: n }, (_, i) => lead(String(9000000000 + i), (i % 3) + 1)));
  assert.ok(rs.every((r) => r.code === 201)); await invariants();
});
test("quota, pending, inactive", async () => {
  await reset();
  for (let i = 0; i < 11; i++) await lead(String(8000000000 + i), 1);
  assert.equal(await db.customerLead.count({ where: { status: "PENDING" } }), 1);
  await admin({ action: "toggle", providerId: 6 });
  assert.ok(!(await lead("7000000000", 2)).body.providers.includes(6));
  await invariants();
});
test("payments and webhooks", async () => {
  assert.equal((await admin({ action: "success" })).body.result, "activated");
  assert.equal((await admin({ action: "failed" })).body.result, "failed-recorded");
  assert.equal((await admin({ action: "duplicate" })).body[1].result, "duplicate-ignored");
  assert.equal((await admin({ action: "invalid" })).body.code, 401);
  assert.equal((await post("/api/test", { action: "quotas" })).code, 401);
});
test("notification failure and retry", async () => {
  await db.notification.updateMany({ data: { status: "PENDING" } });
  const n = await db.leadAssignment.count();
  await admin({ action: "notifyFail" });
  assert.ok((await db.notification.count({ where: { status: "FAILED" } })) > 0);
  await admin({ action: "notify" });
  assert.equal(await db.notification.count({ where: { status: "FAILED" } }), 0);
  assert.equal(await db.leadAssignment.count(), n);
});
