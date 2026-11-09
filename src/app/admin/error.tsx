"use client";
import { useEffect } from "react";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="card max-w-xl p-8">
      <h1 className="font-serif text-2xl">This page could not load</h1>
      <p className="mt-2 text-sm text-ink/60">Your changes elsewhere are safe. Try again; if it keeps happening, check the database connection.</p>
      <button onClick={reset} className="btn mt-5">Try again</button>
    </div>
  );
}
