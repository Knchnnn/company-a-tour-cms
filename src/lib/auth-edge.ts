// Shared by middleware (edge runtime) and server code. No Node-only imports here.
export const SESSION_COOKIE = "ca_session";

export function secretKey(): Uint8Array {
  const s = process.env.AUTH_SECRET;
  const isPlaceholder = !!s && s.startsWith("local-dev-secret");
  if (!s || s.length < 16 || (isPlaceholder && process.env.NODE_ENV === "production")) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET is missing, too short, or still the local placeholder. Set a long random value (openssl rand -base64 48) in your hosting environment.");
    }
    return new TextEncoder().encode("dev-only-secret-not-for-production");
  }
  return new TextEncoder().encode(s);
}
