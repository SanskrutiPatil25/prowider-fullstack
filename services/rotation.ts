export const RULES: Record<number, { must: number[]; pool: number[] }> = {
  1: { must: [1], pool: [2, 3, 4] },
  2: { must: [5], pool: [6, 7, 8] },
  3: { must: [1, 4], pool: [2, 3, 5, 6, 7, 8] },
};
export function choose(serviceId: number, eligible: Set<number>, last: number) {
  const { must, pool } = RULES[serviceId];
  const need = 3 - must.length;
  const picked = [...pool.filter((i) => i > last), ...pool.filter((i) => i <= last)].filter((i) => eligible.has(i)).slice(0, need);
  return { must, picked, blocked: must.filter((i) => !eligible.has(i)), ok: picked.length === need && must.every((i) => eligible.has(i)) };
}
