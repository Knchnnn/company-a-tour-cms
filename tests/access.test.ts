import { test } from "node:test";
import assert from "node:assert/strict";
import { can, ROLES } from "../src/lib/roles";
import { publicEnquirySchema, packageSchema, staffEnquirySchema, enquiryPatchSchema, quoteSchema } from "../src/lib/schemas";
import { renderMarkdown } from "../src/lib/markdown";

test("role matrix: who may do what", () => {
  assert.deepEqual(ROLES, ["ADMIN", "EDITOR", "CONSULTANT"]);
  // content (packages, journal)
  assert.equal(can("ADMIN", "content"), true);
  assert.equal(can("EDITOR", "content"), true);
  assert.equal(can("CONSULTANT", "content"), false);
  // enquiries, replies and quotes
  assert.equal(can("CONSULTANT", "enquiries"), true);
  assert.equal(can("ADMIN", "enquiries"), true);
  assert.equal(can("EDITOR", "enquiries"), false);
  // admin-only
  for (const cap of ["assign", "activity", "erase"] as const) {
    assert.equal(can("ADMIN", cap), true);
    assert.equal(can("EDITOR", cap), false);
    assert.equal(can("CONSULTANT", cap), false);
  }
  assert.equal(can("TRAVELLER", "content"), false); // unknown roles get nothing
});

test("inputs are validated: bad data is rejected before it reaches the database", () => {
  assert.equal(publicEnquirySchema.safeParse({ name: "A", email: "not-an-email", message: "short", consentContact: true }).success, false);
  assert.equal(staffEnquirySchema.safeParse({ name: "Ann", email: "a@b.co", message: "hello there", source: "FAX", consentAttested: true }).success, false);
  assert.equal(enquiryPatchSchema.safeParse({ status: "HACKED" }).success, false);
  assert.equal(enquiryPatchSchema.safeParse({ exMonth: 13 }).success, false);
  assert.equal(quoteSchema.safeParse({ packageId: "p", priceId: "x", customerName: "Ann", adults: 2, discountPercent: 90 }).success, false); // discount capped at 15%
  assert.equal(packageSchema.safeParse({ code: "PKG-1", title: "Trip", region: "Kerala", durationDays: 3, coverImage: "javascript:alert(1)" }).success, false);
  assert.equal(packageSchema.safeParse({ code: "PKG-1", title: "Trip", region: "Kerala", durationDays: 3, prices: [{ season: "x", monthFrom: 1, monthTo: 12, pricePerPerson: 5, gstPercent: 5 }] }).success, false); // price too low
});

test("blog content cannot inject scripts or event handlers", () => {
  const html = renderMarkdown('![x](javascript:alert(1))\n\n<img src=x onerror=alert(1)> [a](javascript:alert(2)) "quoted" <script>1</script>');
  assert.ok(!/<script/i.test(html));
  assert.ok(!/<img src=x/i.test(html));
  assert.ok(!/href="javascript:/i.test(html));
  assert.ok(!/src="javascript:/i.test(html));
});

test("image links: long real-world links are accepted, absurd or unsafe ones are rejected with a clear message", () => {
  const base = { code: "PKG-IMG-1", title: "Image test", region: "Kerala", durationDays: 3 };
  const long = "https://images.example.com/photo.jpg?" + "a=1&".repeat(300); // about 1,200 characters
  assert.equal(packageSchema.safeParse({ ...base, coverImage: long }).success, true);
  const tooLong = packageSchema.safeParse({ ...base, coverImage: "https://x.com/" + "a".repeat(2100) });
  assert.equal(tooLong.success, false);
  assert.match(JSON.stringify(tooLong.error?.issues), /too long/);
  assert.equal(packageSchema.safeParse({ ...base, coverImage: "data:image/png;base64,AAAA" }).success, false);
});

test("uploads: files are identified by content, so renamed or dangerous files are refused", async () => {
  const { detectImageType, safeFilename } = await import("../src/lib/image-type");
  const pad = (a: number[]) => new Uint8Array([...a, ...new Array(16).fill(0)]);
  assert.equal(detectImageType(pad([0xff, 0xd8, 0xff, 0xe0])), "image/jpeg");
  assert.equal(detectImageType(pad([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])), "image/png");
  assert.equal(detectImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 ")), "image/webp");
  assert.equal(detectImageType(new TextEncoder().encode("GIF89a\0\0\0\0\0\0")), "image/gif");
  assert.equal(detectImageType(new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>')), null); // SVG can run scripts
  assert.equal(detectImageType(new TextEncoder().encode("<html><script>alert(1)</script></html>")), null);
  assert.equal(detectImageType(new TextEncoder().encode("MZ\x90\0 this is an exe renamed to .jpg")), null);
  assert.equal(detectImageType(new Uint8Array([1, 2, 3])), null);
  assert.equal(safeFilename("../../etc/pass wd<script>.jpg"), ".._.._etc_pass wd_script_.jpg".replace(/\//g, "_"));
});
