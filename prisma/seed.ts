// Fills the database with the admin account, the demo account, the clinic handbook
// for the AI assistant and (with --demo-analytics) sample requests and visits. Safe to run many times.
import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { chunkText } from "../src/lib/knowledge/chunk";
import { writeDefaultContent } from "../src/lib/content-defaults";
import { resetDemoData } from "../src/lib/demo-data";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

async function main() {
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@northvale.example").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.length < 8) throw new Error("Set ADMIN_PASSWORD (8+ characters) in .env first");

  await db.user.upsert({
    where: { email: adminEmail },
    update: { passwordHash: await bcrypt.hash(adminPassword, 10), role: "ADMIN" },
    create: { email: adminEmail, name: "Clinic Admin", passwordHash: await bcrypt.hash(adminPassword, 10), role: "ADMIN" },
  });
  await db.user.upsert({
    where: { email: "demo@northvale.example" },
    update: {},
    // The demo user can't log in with a password; only via the "Try the demo" button.
    create: { email: "demo@northvale.example", name: "Demo Visitor", passwordHash: "!", role: "DEMO" },
  });

  // Built-in knowledge: the clinic handbook.
  await db.knowledgeDoc.deleteMany({ where: { isBuiltIn: true } });
  const handbook = readFileSync(path.join(__dirname, "clinic-handbook.md"), "utf8");
  const chunks = chunkText(handbook, "Clinic handbook");
  await db.knowledgeDoc.create({
    data: {
      title: "Clinic handbook",
      kind: "markdown",
      isBuiltIn: true,
      sizeBytes: Buffer.byteLength(handbook),
      chunks: { create: chunks.map((c, i) => ({ position: i, heading: c.heading, content: c.content })) },
    },
  });

  // Website content (services, prices, doctors) the clinic edits in the admin panel. Kept if already edited.
  if ((await db.service.count()) === 0) await writeDefaultContent(db);

  // Sample requests, AI chats and 180 days of visits. In the public demo (DEMO_MODE=true) they are
  // rewritten on every deploy and every night; otherwise only written into an empty database.
  if (process.argv.includes("--demo-analytics") && (process.env.DEMO_MODE === "true" || (await db.lead.count()) === 0)) {
    const r = await resetDemoData(db);
    console.log(`Demo data: ${r.events} events, ${r.requests} requests over 180 days.`);
  }

  console.log(`Seed done: admin ${adminEmail}, demo account, handbook with ${chunks.length} passages.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
