import { mixes } from "../src/mixes.js";
import { attendanceOptions, purchaseOptions, tournament } from "../src/tournament.js";

const mixIds = new Set(mixes.map(({ id }) => id));
const purchaseIds = new Set(purchaseOptions.map(({ id }) => id));
const attendanceIds = new Set(attendanceOptions.map(({ id }) => id));
const tokenPattern = /^[a-f0-9]{64}$/;

function json(data, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" },
  });
}

async function hash(value) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

async function matchesKey(value, expected) {
  if (!expected || !value || value.length > 200) return false;
  const [a, b] = await Promise.all([hash(value), hash(expected)]);
  let difference = 0;
  for (let index = 0; index < a.length; index += 1) difference |= a[index] ^ b[index];
  return difference === 0;
}

async function body(request) {
  if (!request.headers.get("content-type")?.startsWith("application/json") || !request.body) return null;
  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let length = 0;
  let input = "";
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(input + decoder.decode());
      length += value.byteLength;
      if (length > 1024) {
        await reader.cancel();
        return null;
      }
      input += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  }
}

export async function pollResponse(request, env) {
  const { pathname, origin } = new URL(request.url);
  const authorization = request.headers.get("Authorization");
  try {
    if (pathname === "/api/turnier/auswertung" && request.method === "GET") {
      if (!authorization?.startsWith("Bearer ") || !(await matchesKey(authorization.slice(7), env.POLL_RESULTS_KEY))) {
        return json({ error: "Diese Auswertung ist nur fürs LEANICE-Team." }, 401);
      }
      const { results } = await env.DB.prepare(
        "SELECT attendance, flavor, flavor_2, flavor_3, likelihood, COUNT(*) AS votes FROM tournament_votes WHERE event_id = ?1 GROUP BY attendance, flavor, flavor_2, flavor_3, likelihood",
      ).bind(tournament.id).all();
      return json({ event: tournament.id, results });
    }

    if (pathname !== "/api/turnier" || request.method !== "PUT") return json({ error: "Nicht gefunden." }, 404);
    if (!tournament.enabled) return json({ error: "Die Abstimmung ist geschlossen." }, 410);
    if (request.headers.get("Origin") !== origin) return json({ error: "Ungültige Anfrage." }, 403);

    const vote = await body(request);
    if (!vote || typeof vote.token !== "string" || !tokenPattern.test(vote.token)
      || !attendanceIds.has(vote.attendance)
      || (vote.attendance === "no" ? vote.flavor !== null : vote.flavor !== "none" && !mixIds.has(vote.flavor))) {
      return json({ error: "Bitte wähle eine gültige Antwort." }, 400);
    }
    const oldClient = vote.likelihood === undefined;
    const wantsIce = mixIds.has(vote.flavor);
    if (!oldClient && (wantsIce ? !purchaseIds.has(vote.likelihood) : vote.likelihood !== null)) {
      return json({ error: "Bitte wähle eine gültige Kaufwahrscheinlichkeit." }, 400);
    }

    const hasPortions = vote.portions !== undefined;
    if (hasPortions && (!Array.isArray(vote.portions) || vote.portions.length > 3
      || vote.portions.some((id) => !mixIds.has(id))
      || (wantsIce ? vote.portions[0] !== vote.flavor || oldClient : vote.portions.length !== 0))) {
      return json({ error: "Bitte wähle für jede Portion eine Sorte. Maximal drei Portionen sind möglich." }, 400);
    }

    const tokenHash = Array.from(await hash(vote.token), (byte) => byte.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare(
      `INSERT INTO tournament_votes (event_id, voter_hash, attendance, flavor, likelihood, flavor_2, flavor_3) VALUES (?1, ?2, ?3, ?4, ?5, ?7, ?8)
       ON CONFLICT(event_id, voter_hash) DO UPDATE SET
         likelihood = CASE
           WHEN ?6 = 1 AND tournament_votes.attendance = excluded.attendance
             AND tournament_votes.flavor IS excluded.flavor THEN tournament_votes.likelihood
           ELSE excluded.likelihood
         END,
         flavor_2 = CASE WHEN ?9 = 0 AND tournament_votes.flavor IS excluded.flavor THEN tournament_votes.flavor_2 ELSE excluded.flavor_2 END,
         flavor_3 = CASE WHEN ?9 = 0 AND tournament_votes.flavor IS excluded.flavor THEN tournament_votes.flavor_3 ELSE excluded.flavor_3 END,
         attendance = excluded.attendance,
         flavor = excluded.flavor`,
    ).bind(tournament.id, tokenHash, vote.attendance, vote.flavor, vote.likelihood ?? null, Number(oldClient),
      vote.portions?.[1] ?? null, vote.portions?.[2] ?? null, Number(hasPortions)).run();
    return json({ saved: true });
  } catch (error) {
    console.error("Tournament database operation failed", error.message);
    return json({ error: "Speichern oder Laden fehlgeschlagen. Bitte versuch es noch einmal." }, 503);
  }
}
