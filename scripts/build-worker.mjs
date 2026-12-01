import { cp, mkdir, writeFile } from "node:fs/promises";

await mkdir("dist/server/src", { recursive: true });
await cp("worker", "dist/server/worker", { recursive: true });
await cp("src/mixes.js", "dist/server/src/mixes.js");
await cp("src/tournament.js", "dist/server/src/tournament.js");
await writeFile("dist/server/index.js", 'export { default } from "./worker/index.js";\n');

const wrangler = {
  main: "index.js",
  name: "leanice-3ck",
  compatibility_date: "2026-05-15",
  assets: { directory: "../client", binding: "ASSETS" },
};
await writeFile("dist/server/wrangler.json", JSON.stringify(wrangler, null, 2) + "\n");
