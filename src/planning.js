import { purchaseOptions } from "./tournament.js";

const percent = (value) => Math.round(Math.min(100, Math.max(0, Number(value) || 0)));
const legacyRates = { yes: 70, maybe: 30 };

export function calculatePlan(votes, mixes, weights) {
  const purchaseRates = new Map(purchaseOptions.map(({ id, weight }) => [id, percent(weights[id] ?? weight)]));
  const maybeAttendance = percent(weights.maybeAttendance ?? 50);
  const reserve = percent(weights.buffer ?? 10);
  const totals = { total: 0, yes: 0, maybe: 0, no: 0 };
  const plan = [...mixes, { id: "none", name: "Kein Eis" }].map(({ id, name }) => ({
    id, name, yes: 0, maybe: 0, portions: 0, demand: 0,
    likelihood: Object.fromEntries([...purchaseRates.keys(), "unknown"].map((key) => [key, 0])),
  }));
  const rows = new Map(plan.map((row) => [row.id, row]));
  for (const { attendance, flavor, flavor_2, flavor_3, likelihood, votes: rawVotes } of votes) {
    const count = Number(rawVotes);
    totals.total += count;
    totals[attendance] += count;
    for (const portion of [flavor, flavor_2, flavor_3]) {
      const row = rows.get(portion);
      if (!row) continue;
      row[attendance] += count;
      if (portion === "none") continue;

      const rate = purchaseRates.get(likelihood);
      if (rate === undefined) {
        row.likelihood.unknown += count;
        row.demand += count * legacyRates[attendance] * 100;
      } else {
        row.likelihood[likelihood] += count;
        row.demand += count * rate * (attendance === "maybe" ? maybeAttendance : 100);
      }
    }
  }
  for (const row of plan) {
    row.portions = Math.ceil(row.demand * (100 + reserve) / 1000000);
  }
  return { totals, plan };
}
