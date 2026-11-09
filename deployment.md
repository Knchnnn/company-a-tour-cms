# Deployment and running guide

- **GitHub repository (public):** ADD YOUR GITHUB URL HERE
- **Live app:** ADD YOUR LIVE URL HERE (leave "not deployed" if you did not deploy)

---

## 1. Run it locally, step by step

You need **Node.js 20 or newer** (built and checked on Node 22), **npm**, and **Git**. No database server is needed: locally it uses SQLite, a single file.

1. Get the code: `git clone <your repository URL>` then `cd company-a-tour-cms` (or unzip the project and open that folder).
2. Install: `npm install`
3. Create your settings file: `cp .env.example .env` (on Windows: `copy .env.example .env`). The defaults work locally. Nothing else needs to be filled in.
4. Create the database and load demo content: `npm run setup:demo`
   - Use `npm run setup` instead if you want an **empty** site with only the staff logins.
5. Start it: `npm run dev`, then open http://localhost:3000
6. Sign in at http://localhost:3000/login (or the "Staff login" link in the footer) with the demo accounts below.

Other commands: `npm test` (26 tests), `npm run typecheck`, `npm run db:clear` (delete all packages, posts and enquiries, keep staff), `npm run db:sample` (load demo content into an empty database), `npm run db:studio` (browse the database).

---

## 2. Demo login details for the reviewer

These are demo accounts created by the seed. They belong to a fictional company, and all demo names, emails and phone numbers are made up.

| Role | Email | Password | What it can do |
|---|---|---|---|
| Admin | admin@companya.test | ChangeMe!2026 | everything: assign enquiries, activity log, delete, content |
| Editor | editor@companya.test | ChangeMe!2026 | packages and journal only |
| Consultant | riya@companya.test | ChangeMe!2026 | enquiries, replies and quotes (own and unassigned enquiries) |
| Consultant | arun@companya.test | ChangeMe!2026 | same as above |

The travellers need no login: they browse the public site and send an enquiry.

### A five-minute tour
1. **Public site:** open the home page, then **Packages**. Try the search (for example `houseboat`) and the filters. Open **PKG-KL-07** (Munnar, Thekkady and Alleppey houseboat): day-wise itinerary, hotels, seasonal prices, photos, map, and the Enquire form. Resize to a phone width.
2. **Send an enquiry:** on that page enter a name, email, a message such as `2 adults and 1 kid, Kerala 5-6 nights in December, budget around 1.2 lakh total, houseboat a must`, tick the consent box and send.
3. **Admin inbox:** sign in as Admin. Open the new enquiry. Next to the original message you will see the extracted details, the best-fit packages with prices from the price table, and a draft reply. Correct a field, press **Save & refresh suggestions**, edit the draft, send it, then build a quote.
4. **When the AI is unsure:** open the enquiry from **Rahul Verma** ("I want to plan a holiday"). It shows a "Not sure about" note and the draft asks questions instead of guessing. Open **Jonas Becker** to see a package flagged as shorter than requested.
5. **Content:** as Editor open **Packages**, change a season price, add a note and **Save changes**; use **Preview**, **Version history › Restore**, **Duplicate**, and try **Scheduled** under *Publish*. Open **Journal** and see a story with related packages.
6. **Quote:** open the quote link from the enquiry (**Open / PDF**) and use **Download PDF**.

---

## 3. How it is deployed

**Hosting:** the Next.js app runs on **Vercel**; the database is **PostgreSQL on Neon** (both have free plans). The same code runs locally on SQLite: `scripts/prepare-db.mjs` picks the database type from `DATABASE_URL` automatically.

### One-time setup
1. **Push the code to a public GitHub repository.** Do not commit `.env` (it is git-ignored). Keep your commit history.
2. **Create a Neon project** (neon.tech), choose a region close to your users (Singapore or Mumbai for India), and copy its **connection string**.
3. **Create the tables and demo content in that database, from your own computer:**
   - macOS / Linux: `DATABASE_URL="<your Neon connection string>" npm run setup:demo`
   - Windows PowerShell: `$env:DATABASE_URL="<your Neon connection string>"; npm run setup:demo`
   - This switches `prisma/schema.prisma` to PostgreSQL in your working copy. That is expected; run `git checkout prisma/schema.prisma` afterwards (it flips back by itself next time you work locally).
   - Do this **before** the first deploy, so the first build has data to show.
4. **Import the project in Vercel** (vercel.com > Add New > Project > pick the GitHub repository). Framework: Next.js (detected). Leave the build and install commands as they are (`npm run build` is already set up).
5. **Add the environment variables** (section 4) in Vercel > Settings > Environment Variables, then **Deploy**.
6. When the site has its address, set `NEXT_PUBLIC_APP_URL` to it and **Redeploy** (this value is baked into pages at build time).
7. **Check it works:** open `/api/health` (should show `{"ok":true,"database":"up"}`), then `/`, `/packages`, `/sitemap.xml`, and sign in at `/login`.
8. Paste the live URL at the top of this file and of the design document.

**Other hosts:** Render, Railway or any Node server also work. Build command `npm install && npm run build`, start command `npm start`, same variables, and a PostgreSQL database.

---

## 4. Environment variables (names only; set the values in your host, never in the repository)

| Name | Needed? | Purpose |
|---|---|---|
| `DATABASE_URL` | yes | database connection (`file:./dev.db` locally, a PostgreSQL URL when deployed) |
| `AUTH_SECRET` | yes, in production | signs staff login cookies. The app refuses to start sessions in production without a strong value |
| `NEXT_PUBLIC_APP_URL` | yes, in production | public address of the site (links, sitemap, canonical URLs) |
| `OPENAI_API_KEY` | optional | turns on the OpenAI refinement of enquiry reading; without it the built-in rules engine is used |
| `OPENAI_MODEL` | optional | which OpenAI model to use |
| `INBOUND_WEBHOOK_SECRET` | optional | enables the endpoint that lets chat, WhatsApp and email tools forward enquiries |
| `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_EMAIL` | recommended | contact details shown on the site |
| `NEXT_PUBLIC_IMAGE_HOSTS` | optional | extra image hosts, if photos are not on Unsplash |
| `SEED_PASSWORD` | optional, only when seeding | password given to the demo staff accounts |

---

## 5. Before real customers use it
- Change the demo staff passwords (or run the seed with your own `SEED_PASSWORD`) and remove demo accounts you do not need.
- Replace the sample photos (upload your own in the editors) and the company contact details. Uploaded photos live in the database; for a very large photo library, move them to a storage service such as S3 or Cloudinary.
- Fill `data/legacy-redirects.csv` with the 140 old URLs and redeploy.
- Connect a real email and WhatsApp provider in `src/lib/messaging.ts`. Messages are simulated today.
- Have the privacy notice reviewed (DPDP Act 2023).
- Switch on database backups in your Postgres host.

## 6. If something goes wrong
| Problem | Fix |
|---|---|
| Pages are empty after the first deploy | the tables were created after the build: run step 3 against the live database, then redeploy (or wait 60 seconds) |
| "AUTH_SECRET is missing…" error on sign in | set `AUTH_SECRET` in the host and redeploy |
| Photos from a link do not load | add the photo host to `NEXT_PUBLIC_IMAGE_HOSTS` (or use Unsplash links). Photos you upload yourself need nothing |
| "Upload failed" or "larger than 4 MB" | choose a smaller photo; the host limits request size to about 4.5 MB. Photos are shrunk automatically first |
| `/api/health` says `database: down` | check `DATABASE_URL` in the host; with Neon use the connection string that ends with `sslmode=require` |
| Too many database connections | use the pooled connection string from Neon |
| Changes do not show on the public site | public pages refresh within 60 seconds and instantly after a save in the admin |
