# Company A: Tour CMS

Public Kerala / South India holiday site, package CMS, journal CMS, enquiry inbox with AI-assisted triage, and quote builder.

Stack: Next.js 14 (App Router), TypeScript, Prisma, Tailwind. SQLite locally, PostgreSQL in production.

## Run it

```bash
npm install
cp .env.example .env        # then set AUTH_SECRET (any 16+ characters locally)
npm run setup:demo          # creates the database, staff logins and realistic demo content (use `npm run setup` for an empty site)
npm run dev                 # http://localhost:3000
```

`npm run setup` is safe to repeat; it never duplicates or overwrites data. **The site starts empty.** Add your own packages, journal posts and enquiries in the admin.

Already ran an earlier version and want the sample content gone? Run `npm run db:clear`. It deletes all packages, journal posts, enquiries, quotes and the activity log, and keeps the staff accounts.

Sign in at `/login` (password for all four: `ChangeMe!2026`, or set `SEED_PASSWORD` before seeding):

| Role | Email | Can do |
|---|---|---|
| Admin | admin@companya.test | everything, incl. assign enquiries, activity log, data erasure |
| Editor | editor@companya.test | packages and journal |
| Consultant | riya@companya.test, arun@companya.test | enquiries (own + unassigned), replies, quotes |

**Change these passwords and remove the demo users before going live.**

## Useful commands

```bash
npm test            # 26 tests (extraction, matching, prices, working-hours SLA, validation). Includes the AI-unsure cases, access control and input validation
npm run typecheck   # strict TypeScript
npm run db:studio   # browse the database
```

## How the main flows work

- **Change a price in minutes:** Admin › Packages › open a package › *Prices by season* › edit › *Save changes*. The live page refreshes within a minute. Every save is a version; *Restore* brings an old one back as a draft.
- **Archive or delete:** *Archived* hides a package from the website but keeps it. Admins also get *Delete permanently* at the bottom of a package (not available if the package already has quotes; archive it instead).
- **Publish, schedule, preview:** choose Draft / Published / Scheduled in the *Publish* section. *Preview* shows the saved package exactly as travellers see it; *Share preview* makes a 7-day link for someone without a login.
- **Photos:** in the package and journal editors, press **Upload a photo** to choose a picture from your computer or phone. It is shrunk automatically (longest side 2000 px) and stored with the data, so it works on any host. You can still paste an image link instead. Allowed: JPG, PNG, WebP, GIF, up to 4 MB after shrinking.
- **Journal:** Admin › Journal. Toolbar editor with live preview, categories, SEO fields and *Related packages*. Related packages appear under the story, and the story appears on those package pages.
- **Enquiries from any channel:** the website form and package-page forms save straight in. Staff use *Log an enquiry* for phone, WhatsApp, email and chat. A forwarder (Zapier, Make, a WhatsApp Business webhook) can `POST /api/enquiries/inbound` with header `x-webhook-secret` (see `src/lib/schemas.ts › inboundSchema`).
- **Every enquiry** gets an instant acknowledgement from a fixed template, is read for travellers / dates / destination / budget / must-haves, is assigned to the consultant with the fewest open enquiries, and gets a reply deadline of 60 working minutes (Mon–Sat 9–6 IST).
- **AI safety rules:** extracted fields sit beside the original message and can be corrected; nothing is sent until a person presses Send; prices in suggestions and drafts come only from the package price table. Without `OPENAI_API_KEY` a built-in rules engine does the extraction.
- **Quotes:** built from a package and season price, with a public link `/quote/<token>`. *Download PDF* uses the browser's Save as PDF (print stylesheet).

## Things to replace before launch

- Company phone, email and city: `src/lib/site.ts` (or `NEXT_PUBLIC_PHONE`, `NEXT_PUBLIC_EMAIL`).
- Sample photos (Unsplash links) with the company's own. Paste image links into the editor; add your image host to `NEXT_PUBLIC_IMAGE_HOSTS` so it is optimised.
- The 140 legacy redirects: `data/legacy-redirects.csv`.
- Privacy notice text (`/privacy`) after legal review.

## Mocked or simulated (as agreed for this phase)

Outbound email and WhatsApp are logged to the server console and marked "simulated send" in the inbox. Swap in a real provider in `src/lib/messaging.ts`; nothing else changes.

See `COVERAGE.md` for the requirement-by-requirement status and known limits, and `deployment.md` for running it, demo logins and going live.
