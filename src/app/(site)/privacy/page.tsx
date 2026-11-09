import type { Metadata } from "next";
import { SITE } from "@/lib/site";
import { PRIVACY_VERSION } from "@/lib/consent";

export const metadata: Metadata = { title: "Privacy notice", alternates: { canonical: "/privacy" } };

// Template written to follow the Digital Personal Data Protection Act, 2023. Have counsel review before launch.
export default function Privacy() {
  return (
    <div className="container-x max-w-3xl py-10 md:py-14">
      <h1 className="font-serif text-4xl">Privacy notice</h1>
      <p className="mt-2 text-sm text-ink/55">Version {PRIVACY_VERSION}</p>
      <div className="prose-blog mt-8">
        <h2>What we collect</h2>
        <p>When you send an enquiry we collect your name, email address, phone number (optional) and the details you write about your trip. We also record the page you enquired from and the time you gave consent.</p>
        <h2>Why we collect it</h2>
        <p>Only to reply to your enquiry, prepare a quote and, if you book, arrange your trip. We do not sell your data and do not use it for unrelated marketing.</p>
        <h2>WhatsApp</h2>
        <p>We follow up on WhatsApp only if you tick the optional WhatsApp box on the form, or if you message us there first.</p>
        <h2>How long we keep it</h2>
        <p>Enquiries that do not lead to a booking are deleted after 24 months. Booking records are kept as long as the law requires for tax and accounting.</p>
        <h2>Your rights</h2>
        <p>You can ask us to show, correct or permanently delete your data, or withdraw consent at any time, by writing to <a href={`mailto:${SITE.email}`}>{SITE.email}</a>. We will act on your request promptly.</p>
        <h2>Who handles your data</h2>
        <p>{SITE.name}, {SITE.city}. Your data is accessed only by our travel consultants and the service providers who host this website.</p>
      </div>
    </div>
  );
}
