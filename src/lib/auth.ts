import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { db } from "./db";
import { SESSION_COOKIE, secretKey } from "./auth-edge";
import { can, type Capability, type Role } from "./roles";
import { ApiError } from "./api";

export type SessionUser = { id: string; name: string; email: string; role: Role };

const MAX_AGE = 60 * 60 * 24 * 7;

export async function login(email: string, password: string): Promise<SessionUser | null> {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  // Compare even when the user is missing so response time does not reveal valid emails
  const hash = user?.passwordHash ?? "$2a$10$invalidinvalidinvalidinvalidinvalidinvalidinvalidinvalidiu";
  const okPw = await bcrypt.compare(password, hash);
  if (!user || !user.active || !okPw) return null;
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE}s`)
    .sign(secretKey());
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
  return { id: user.id, name: user.name, email: user.email, role: user.role as Role };
}

export function logout() {
  cookies().delete(SESSION_COOKIE);
}

/** Current user, re-checked against the database so deactivated staff lose access immediately. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    if (!payload.sub) return null;
    const u = await db.user.findUnique({ where: { id: payload.sub } });
    if (!u || !u.active) return null;
    return { id: u.id, name: u.name, email: u.email, role: u.role as Role };
  } catch {
    return null;
  }
}

/** For API routes: throws a 401/403 ApiError. */
export async function requireApiUser(cap?: Capability): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) throw new ApiError(401, "Please sign in again.");
  if (cap && !can(u.role, cap)) throw new ApiError(403, "Your role does not allow this action.");
  return u;
}

/** For server-rendered admin pages: redirects instead of throwing. */
export async function requirePageUser(cap?: Capability): Promise<SessionUser> {
  const u = await currentUser();
  if (!u) redirect("/login");
  if (cap && !can(u.role, cap)) redirect("/admin?denied=1");
  return u;
}
