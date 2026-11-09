import Link from "next/link";
import Photo from "@/components/Photo";
import PackageCard from "@/components/PackageCard";
import JsonLd from "@/components/JsonLd";
import { listPublished, publicBlogWhere } from "@/lib/packages";
import { db } from "@/lib/db";
import { SITE } from "@/lib/site";

export const revalidate = 60;

async function load() {
  try {
    const [packages, posts] = await Promise.all([
      listPublished(),
      db.blogPost.findMany({ where: publicBlogWhere(), orderBy: { createdAt: "desc" }, take: 3 }),
    ]);
    return { packages, posts };
  } catch (e) {
    console.error("[home]", e);
    return { packages: [], posts: [] };
  }
}

export default async function Home() {
  const { packages, posts } = await load();
  const hero = packages[0]?.coverImage || "https://images.unsplash.com/photo-1602216056096-3b40cc0c9944";
  return (
    <>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "TravelAgency", name: SITE.name, url: SITE.url, areaServed: "South India", address: { "@type": "PostalAddress", addressLocality: "Kochi", addressRegion: "Kerala", addressCountry: "IN" } }} />
      <section className="relative h-[78vh] min-h-[480px] w-full bg-[#13271f]">
        <Photo src={hero} alt="Kerala backwaters at sunrise" priority sizes="100vw" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
        <div className="container-x absolute inset-0 flex items-center">
          <div className="max-w-xl text-white">
            <div className="text-xs font-bold uppercase tracking-[0.18em] text-white/80">Kerala · South India</div>
            <h1 className="mt-4 font-serif text-4xl leading-[1.1] md:text-6xl">Holidays planned the slow, local way</h1>
            <p className="mt-5 max-w-md text-base text-white/85 md:text-lg">Day-by-day itineraries, honest per-person prices and a real person who replies within the hour.</p>
            <Link href="/packages" className="btn mt-8 !border-white !bg-white !text-forest hover:!bg-mist">Browse packages</Link>
          </div>
        </div>
      </section>


      <section className="section container-x pb-6" aria-labelledby="feat">
        <div className="flex items-end justify-between gap-4"><h2 id="feat" className="font-serif text-3xl">Popular trips</h2><Link href="/packages" className="text-sm text-forest underline underline-offset-4">See all</Link></div>
        {packages.length ? (
          <div className="mt-7 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">{packages.slice(0, 6).map((p) => <PackageCard key={p.id} p={p} />)}</div>
        ) : <p className="mt-6 text-ink/60">New packages are on their way. <Link href="/enquire" className="text-forest underline">Tell us what you are looking for.</Link></p>}
      </section>

      <section className="section container-x">
        <div className="grid gap-8 md:grid-cols-3">
          {[
            ["Clear prices", "Every price is per person on twin sharing, with GST shown. No surprises at checkout."],
            ["Answered within the hour", "A travel consultant replies to every enquiry within an hour, Monday to Saturday."],
            ["Planned by locals", "Our team lives in Kochi and knows which houseboat, homestay and viewpoint is worth your time."],
          ].map(([t, d]) => (<div key={t}><h3 className="font-serif text-xl">{t}</h3><p className="mt-2 text-ink/65">{d}</p></div>))}
        </div>
      </section>

      {posts.length > 0 && (
        <section className="container-x" aria-labelledby="journal">
          <div className="flex items-end justify-between gap-4"><h2 id="journal" className="font-serif text-3xl">From the journal</h2><Link href="/journal" className="text-sm text-forest underline underline-offset-4">All stories</Link></div>
          <div className="mt-7 grid gap-6 md:grid-cols-3">
            {posts.map((b) => (
              <Link key={b.id} href={`/journal/${b.slug}`} className="group">
                <div className="relative aspect-[16/10] overflow-hidden rounded-2xl bg-mist"><Photo src={b.coverImage} alt={b.title} sizes="(max-width: 768px) 92vw, 380px" /></div>
                <div className="eyebrow mt-4">{b.category}</div>
                <h3 className="mt-1.5 font-serif text-xl leading-snug group-hover:underline">{b.title}</h3>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
