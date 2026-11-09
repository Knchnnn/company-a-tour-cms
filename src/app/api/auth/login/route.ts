import { z } from "zod";
import { handle, json, readJson, ApiError } from "@/lib/api";
import { login } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const schema = z.object({ email: z.string().trim().email("Enter your email"), password: z.string().min(1, "Enter your password").max(200) });

export const POST = handle(async (req) => {
  const body = schema.parse(await readJson(req));
  if (!rateLimit(`login:${clientIp(req)}:${body.email}`, 8, 10 * 60_000)) throw new ApiError(429, "Too many attempts. Please wait a few minutes.");
  const user = await login(body.email, body.password);
  if (!user) throw new ApiError(401, "Email or password is incorrect.");
  return json({ ok: true, role: user.role });
});
