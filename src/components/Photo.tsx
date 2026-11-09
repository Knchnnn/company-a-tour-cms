"use client";
import Image from "next/image";
import { useState } from "react";

const HOSTS = ["images.unsplash.com", ...(process.env.NEXT_PUBLIC_IMAGE_HOSTS || "").split(",").map((s) => s.trim()).filter(Boolean)];

function optimisable(src: string) {
  if (src.startsWith("/")) return true;
  try { return HOSTS.includes(new URL(src).hostname); } catch { return false; }
}

/** Fills its (relative, sized) parent. Falls back to a calm gradient if the image is missing or fails to load. */
export default function Photo({ src, alt, sizes, priority = false, className = "" }: { src: string; alt: string; sizes: string; priority?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return <div aria-hidden className={`absolute inset-0 bg-gradient-to-br from-[#2f6b55] to-[#13271f] ${className}`} />;
  if (!optimisable(src)) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} loading={priority ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className={`absolute inset-0 h-full w-full object-cover ${className}`} />;
  }
  return <Image src={src} alt={alt} fill sizes={sizes} priority={priority} quality={75} onError={() => setFailed(true)} className={`object-cover ${className}`} />;
}
