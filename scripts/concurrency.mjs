// Fires 20 enquiries at once. Run against a freshly seeded TEST database.
const url = process.env.BASE_URL ?? "http://localhost:3000";
const base = Date.now() % 100000000;
const res = await Promise.all(Array.from({ length: 20 }, (_, i) =>
  fetch(`${url}/api/leads`, { method: "POST", body: JSON.stringify({
    name: "Test User", city: "Pune", description: "Concurrency test",
    mobile: `9${String(base + i).padStart(9, "0")}`, serviceId: (i % 3) + 1 }) })
    .then(async (r) => ({ code: r.status, ...(await r.json()) }))));
console.table(res.map(({ code, status, providers, reason }) => ({ code, status, providers: String(providers ?? ""), reason })));
