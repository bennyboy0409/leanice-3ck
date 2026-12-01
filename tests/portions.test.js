import test from "node:test";
import assert from "node:assert/strict";
import { pollResponse } from "../worker/poll.js";
import { createLocalDatabase } from "../scripts/local-database.mjs";
import { calculatePlan } from "../src/planning.js";
import { mixes } from "../src/mixes.js";

test("one person, repeated portions, edits and older ballots", async () => {
  const env = { DB: createLocalDatabase(), POLL_RESULTS_KEY: "local-test" };
  const origin = "http://localhost";
  const base = { token: "1".repeat(64), attendance: "yes", flavor: "twix", likelihood: "certain" };
  const vote = async (changes) => (await pollResponse(new Request(origin + "/api/turnier", {
    method: "PUT", headers: { Origin: origin, "Content-Type": "application/json" },
    body: JSON.stringify({ ...base, ...changes }),
  }), env)).status;
  const results = async () => {
    const response = await pollResponse(new Request(origin + "/api/turnier/auswertung", {
      headers: { Authorization: "Bearer " + env.POLL_RESULTS_KEY },
    }), env);
    assert.equal(response.status, 200);
    return calculatePlan((await response.json()).results, mixes, { certain: 100, buffer: 0 });
  };
  assert.equal(await vote({ portions: ["twix", "twix", "berries"] }), 200);
  assert.equal(await vote({}), 200); // Retry from a cached single-flavor client.
  for (const portions of [[], ["berries"], ["twix", "invalid"], Array(4).fill("twix")]) {
    assert.equal(await vote({ portions }), 400);
  }
  let { totals, plan } = await results();
  assert.equal(totals.total, 1);
  assert.equal(plan.find((row) => row.id === "twix").portions, 2);
  assert.equal(plan.find((row) => row.id === "berries").portions, 1);
  assert.equal(await vote({ portions: ["twix"] }), 200);
  assert.equal((await results()).plan.find((row) => row.id === "berries").portions, 0);
  assert.equal(await vote({ attendance: "maybe", flavor: "none", portions: [], likelihood: null }), 200);
  assert.equal(await vote({ token: "2".repeat(64), likelihood: undefined }), 200);
  ({ totals, plan } = await results());
  assert.equal(totals.total, 2);
  assert.equal(plan.find((row) => row.id === "twix").likelihood.unknown, 1);
  assert.equal(plan.find((row) => row.id === "none").maybe, 1);
  assert.equal(await vote({ attendance: "no", flavor: null, portions: [], likelihood: null }), 200);
  assert.equal((await results()).totals.no, 1);
});
