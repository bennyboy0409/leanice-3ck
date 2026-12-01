import { defineMiddleware } from "astro:middleware";

let database;
export const onRequest = defineMiddleware(async ({ request, url }, next) => {
  if (!import.meta.env.DEV || !url.pathname.startsWith("/api/turnier")) return next();
  const [{ createLocalDatabase }, { pollResponse }] = await Promise.all([
    import("../scripts/local-database.mjs"),
    import("../worker/poll.js"),
  ]);
  database ??= createLocalDatabase();
  return pollResponse(request, { DB: database, POLL_RESULTS_KEY: process.env.POLL_RESULTS_KEY });
});
