"use client";
import { useState } from "react";
const actions: [string, string, number?][] = [["Generate 1 lead","generate",1],["Generate 10","generate",10],["Generate 20","generate",20],
  ["Payment success","success"],["Payment failure","failed"],["Duplicate webhook","duplicate"],["Invalid signature","invalid"],["View quotas","quotas"],
  ["Pending leads","pending"],["Retry allocations","retry"],["Fail notifications","notifyFail"],["Retry notifications","notify"],["Toggle provider active","toggle"]];
export default function Page() {
  const [secret, setSecret] = useState(""), [providerId, setProvider] = useState(1), [out, setOut] = useState(""), [busy, setBusy] = useState(false);
  async function run(action: string, count?: number) {
    setBusy(true);
    try {
      const r = await fetch(action === "retry" ? "/api/admin/retry" : "/api/test", { method: "POST", headers: { "x-admin-secret": secret }, body: JSON.stringify({ action, count, providerId }) });
      setOut(`HTTP ${r.status}\n${JSON.stringify(await r.json(), null, 2)}`);
    } catch { setOut("Request failed"); }
    setBusy(false);
  }
  return <div className="space-y-3"><h1 className="text-2xl font-bold">Test tools</h1>
    <input type="password" placeholder="Admin secret" value={secret} onChange={(e) => setSecret(e.target.value)} />
    <label>Provider (payments, toggle)<select value={providerId} onChange={(e) => setProvider(Number(e.target.value))}>{[1,2,3,4,5,6,7,8].map((i) => <option key={i}>{i}</option>)}</select></label>
    <div className="flex flex-wrap gap-2">{actions.map(([label, a, n]) => <button key={label} disabled={busy} onClick={() => run(a, n)}>{label}</button>)}</div>
    <pre className="overflow-auto rounded bg-white p-3 text-xs">{out}</pre></div>;
}
