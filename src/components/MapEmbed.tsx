export default function MapEmbed({ lat, lng, label }: { lat: number; lng: number; label: string }) {
  const dx = 0.45, dy = 0.3;
  const bbox = [lng - dx, lat - dy, lng + dx, lat + dy].map((n) => n.toFixed(4)).join(",");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat.toFixed(4)},${lng.toFixed(4)}`;
  return (
    <div>
      <iframe src={src} title={`Map of ${label || "the trip"}`} loading="lazy" referrerPolicy="no-referrer" className="h-72 w-full rounded-2xl border border-line md:h-96" />
      <a className="mt-2 inline-block text-sm text-forest underline underline-offset-4" target="_blank" rel="noopener noreferrer"
        href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=9/${lat}/${lng}`}>Open larger map{label ? ` · ${label}` : ""}</a>
    </div>
  );
}
