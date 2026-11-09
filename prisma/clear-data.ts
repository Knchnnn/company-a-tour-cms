/* Deletes ALL packages, prices, versions, journal posts, enquiries, replies, quotes, uploaded photos and the activity log.
   Staff accounts are kept. Use this once to remove sample data from a database you already seeded.
   Run:  npm run db:clear            */
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function main() {
  const [quotes, enquiries, packages, posts, logs] = await db.$transaction([
    db.quote.deleteMany(),
    db.enquiry.deleteMany(), // replies are removed with their enquiry
    db.package.deleteMany(), // prices and versions are removed with their package
    db.blogPost.deleteMany(),
    db.activityLog.deleteMany(),
    db.image.deleteMany(),
  ]);
  console.log(`Deleted ${packages.count} packages, ${posts.count} posts, ${enquiries.count} enquiries, ${quotes.count} quotes, ${logs.count} log entries. Staff accounts kept.`);
}

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => db.$disconnect());
