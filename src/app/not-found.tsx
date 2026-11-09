import Link from "next/link";

export default function NotFound() {
  return (
    <div className="grid min-h-[70vh] place-items-center px-6 text-center">
      <div>
        <div className="eyebrow">404</div>
        <h1 className="mt-3 font-serif text-4xl">We could not find that page</h1>
        <p className="mx-auto mt-3 max-w-sm text-ink/60">It may have moved. Browse our trips or tell us what you are looking for.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><Link href="/packages" className="btn">Browse packages</Link><Link href="/" className="btn btn-light">Home</Link></div>
      </div>
    </div>
  );
}
