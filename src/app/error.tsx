"use client";
import { useEffect } from "react";
import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="grid min-h-[60vh] place-items-center px-6 text-center">
      <div>
        <div className="eyebrow">Something went wrong</div>
        <h1 className="mt-3 font-serif text-3xl">We could not load this page</h1>
        <p className="mx-auto mt-3 max-w-sm text-ink/60">It is probably temporary. Try again, or go back to the home page.</p>
        <div className="mt-6 flex flex-wrap justify-center gap-3"><button onClick={reset} className="btn">Try again</button><Link href="/" className="btn btn-light">Home</Link></div>
      </div>
    </div>
  );
}
