import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

export function createLocalDatabase(path = ":memory:") {
  const database = new DatabaseSync(path);
  const exists = database.prepare("SELECT name FROM sqlite_master WHERE name = 'tournament_votes'").get();
  if (!exists) database.exec(readFileSync(new URL("../drizzle/0000_tournament.sql", import.meta.url), "utf8"));
  const ballotColumns = database.prepare("PRAGMA table_info(tournament_votes)").all();
  if (!ballotColumns.some(({ name }) => name === "likelihood")) {
    database.exec(readFileSync(new URL("../drizzle/0001_purchase_likelihood.sql", import.meta.url), "utf8"));
  }

  if (!ballotColumns.some(({ name }) => name === "flavor_2")) {
    database.exec(readFileSync(new URL("../drizzle/0002_portions.sql", import.meta.url), "utf8"));
  }

  return {
    prepare(sql) {
      // The local API binds positional values as SQLite's numbered named parameters.
      const statement = database.prepare(sql);
      return {
        bind(...values) {
          const parameters = Object.fromEntries(values.map((value, index) => [`?${index + 1}`, value]));
          return {
            run: () => statement.run(parameters),
            all: () => ({ results: statement.all(parameters) }),
          };
        },
      };
    },
  };
}
