import { handle, json } from "@/lib/api";
import { logout } from "@/lib/auth";

export const POST = handle(async () => {
  logout();
  return json({ ok: true });
});
