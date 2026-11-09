import { NextResponse } from "next/server";
import { ZodError } from "zod";

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export type RouteCtx = { params: Record<string, string> };
type Handler<C> = (req: Request, ctx: C) => Promise<Response>;

/** Wraps a route handler so every failure becomes a clean JSON error. */
export function handle<C = RouteCtx>(fn: Handler<C>): Handler<C> {
  return async (req, ctx) => {
    try {
      return await fn(req, ctx);
    } catch (e) {
      if (e instanceof ApiError) return NextResponse.json({ error: e.message }, { status: e.status });
      if (e instanceof ZodError) {
        const first = e.issues[0];
        const where = first?.path.length ? `${first.path.join(" › ")}: ` : "";
        return NextResponse.json({ error: `${where}${first?.message ?? "Invalid input"}` }, { status: 400 });
      }
      console.error("[api]", e);
      return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
    }
  };
}

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ApiError(400, "Request body must be JSON.");
  }
}

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
