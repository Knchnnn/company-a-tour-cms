/* Creates the staff login accounts only. No packages, journal posts or enquiries are added:
   you enter your own content in the admin (or run `npm run db:sample` for demo content).
   Safe to run again: it never duplicates or overwrites. */
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { PASSWORD, STAFF } from "./staff";

const db = new PrismaClient();

async function main() {
  const hash = await bcrypt.hash(PASSWORD, 10);
  for (const u of STAFF) await db.user.upsert({ where: { email: u.email }, update: {}, create: { ...u, passwordHash: hash } });
  console.log(`Ready: ${STAFF.length} staff accounts. Sign in at /login as admin@companya.test.`);
  console.log("The site starts empty: add packages under Admin > Packages, or run `npm run db:sample` for demo content.");
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
