# Coverage against the brief

Status: **Done** = built and covered by tests or type-checked; **Partial** = built with a stated limit; **Not built** = outside this slice.

## Core build
| Requirement | Status | Where / notes |
|---|---|---|
| Public package pages: day-wise itinerary, inclusions, hotels, seasonal pricing, photos, map | Done | `components/PackageView.tsx`. Map is an OpenStreetMap embed with one marker per package |
| Destination pages | Done | `/destinations/[region]`, built from package destinations |
| Search | Done | `/packages` and the header box: text, destination, length, budget, sort; instant, works on phones |
| Package CMS: create, edit, duplicate | Done | `/admin/packages` |
| Seasonal prices (several per package, wrap-around months, GST) | Done | coverage warnings for months with no price |
| Schedule | Done | status *Scheduled* + India-time picker; goes live automatically |
| Preview | Done | `/preview/[id]` for staff, plus signed 7-day share link |
| Version history | Done | every save versioned; restore as draft; edit-conflict protection |
| Blog CMS: editor, images, categories, SEO fields, related packages | Done | Markdown toolbar editor with preview; photos can be uploaded or linked |
| Blog posts link readers to packages | Done | related packages under each story and stories on package pages |
| Enquiry form on every package | Done | on each package page and `/enquire`; package is saved with the enquiry |
| Admin inbox: status, assignment, notes, replies | Done | filters, search, working-hours deadline badges |
| Quote builder, branded PDF and link | Partial | link and print-ready page done; PDF uses the browser's Save as PDF |
| Roles + activity log | Done | Admin / Editor / Consultant, enforced in pages and APIs; log at `/admin/activity` |
| Roles: traveller and staff admin | Done | the traveller is the public visitor who browses and sends an enquiry (no login); staff roles are Admin / Editor / Consultant |
| AI: extraction, 3 best-fit packages, drafted reply | Done | rules engine, optional OpenAI; sample enquiry gives 3 travellers, houseboat must-have, ₹1,02,375 estimate |
| AI safeguards (fields beside message, nothing sent until accepted, prices from table) | Done | |
| Instant acknowledgement from a fixed template | Done | saved in the conversation, sent (simulated) on creation |
| All channels in one inbox | Done | web form, staff logging for phone/WhatsApp/email/chat, inbound webhook |
| Reply within the hour | Done | 60 working minutes, dashboard shows the on-time % against the 90% target |
| Server-rendered pages, versioned CMS | Done | |
| Seed from the sample data | Done (opt-in) | `npm run setup:demo` loads the brief's sample data plus demo extras and five fictional enquiries in different stages; `npm run setup` gives an empty site |

## Constraints
| Requirement | Status | Notes |
|---|---|---|
| Per-person, twin sharing and GST stated on prices | Done | |
| DPDP: consent, WhatsApp consent, erasure | Done | wording stored with each enquiry; WhatsApp blocked without consent; admin can delete an enquiry; privacy page is a template for legal review |
| Clean URLs, sitemap, robots, canonical, structured data | Done | |
| Redirects from 140 old URLs | Partial | mechanism done; supply the real list in `data/legacy-redirects.csv` |
| Loads under 2.5 s on 4G | Designed for | cached pages, optimised images, self-hosted fonts. **Must be measured after deploy** (see deployment.md) |
| English now, Hindi and German later | Not built | all text is in components, no translation layer yet |
| Admin usable by a non-technical editor on a phone | Done | single-page editor, plain labels, sticky save bar |

## Out of scope (per brief)
Online payment, live hotel / flight inventory, visa services, native apps.

## Known limits
- Outbound messages are simulated.
- Uploaded photos are stored in the database (4 MB limit after automatic shrinking). A very large library should move to S3 or Cloudinary. Unused uploads are not cleaned up automatically.
- In-memory rate limiting (single server).
- The brief's sample leaves April–May unpriced for PKG-KL-07. The editor flags it; enquiries for those months show "no price for this month".
- Search is a text match, not a ranked search engine. Fine for around 60 packages.
