// Runs a real PostgreSQL server on this computer for local development.
// No Docker or installation needed. Data is kept in ./.data/postgres.
// Usage: npm run db:local   (keep the window open, Ctrl+C to stop)
import EmbeddedPostgres from "embedded-postgres";
import { existsSync } from "node:fs";
import path from "node:path";

const dataDir = path.resolve(".data/postgres");
const port = Number(process.env.LOCAL_DB_PORT || 5433);

const pg = new EmbeddedPostgres({
  databaseDir: dataDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  autoRehydrateSymlinks: true,
  // UTF-8 like any hosted Postgres (Supabase). Without it Windows picks a local code page (e.g. WIN1251)
  // and rejects characters like "ó" or emoji.
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
});

const firstRun = !existsSync(path.join(dataDir, "PG_VERSION"));
if (firstRun) await pg.initialise();
await pg.start();
if (firstRun) await pg.createDatabase("northvale");

// Older local databases were created with the Windows code page: keep them as northvale_old, make a UTF-8 one.
const client = pg.getPgClient();
await client.connect();
const { rows } = await client.query("select pg_encoding_to_char(encoding) as enc from pg_database where datname = 'northvale'");
if (rows[0] && rows[0].enc !== "UTF8") {
  await client.query("select pg_terminate_backend(pid) from pg_stat_activity where datname = 'northvale' and pid <> pg_backend_pid()");
  await client.query("drop database if exists northvale_old");
  await client.query("alter database northvale rename to northvale_old");
  await client.query("create database northvale encoding 'UTF8' lc_collate 'C' lc_ctype 'C' template template0");
  console.log("Recreated database 'northvale' as UTF-8 (old one kept as 'northvale_old'). Run: npm run db:deploy && npm run db:seed");
}
await client.end();

console.log(`PostgreSQL is running on port ${port}`);
console.log(`DATABASE_URL="postgresql://postgres:postgres@localhost:${port}/northvale"`);

const stop = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30);
