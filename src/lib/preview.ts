import { SignJWT, jwtVerify } from "jose";
import { secretKey } from "./auth-edge";

export async function signPreviewToken(packageId: string): Promise<string> {
  return new SignJWT({ typ: "preview" }).setProtectedHeader({ alg: "HS256" }).setSubject(packageId).setExpirationTime("7d").sign(secretKey());
}

export async function verifyPreviewToken(token: string | undefined, packageId: string): Promise<boolean> {
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return payload.typ === "preview" && payload.sub === packageId;
  } catch {
    return false;
  }
}
