import type { User } from "@/lib/types";
import { unstable_rethrow } from "next/navigation";
import { requireUser } from "./auth";
import { fail, HttpError } from "./errors";

export const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** Only metadata reaches our API. Bound the stream even without Content-Length. */
export async function body(request: Request): Promise<Record<string, unknown>> {
  const limit = 16_000;
  if (Number(request.headers.get("content-length")) > limit)
    fail(413, "Request too large.");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "Missing request body.");
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) {
      await reader.cancel();
      fail(413, "Request too large.");
    }
    chunks.push(value);
  }
  try {
    const data = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (!data || typeof data !== "object" || Array.isArray(data))
      fail(400, "Expected a JSON object.");
    return data;
  } catch {
    return fail(400, "Invalid request.");
  }
}

type Params = Record<string, string>;
type Handler<P> = (request: Request, params: P) => Promise<Response>;

/** Shared error translation and same-origin enforcement for every API endpoint. */
export function apiRoute<P extends Params = Params>(handler: Handler<P>) {
  return async (request: Request, context: { params: Promise<P> }) => {
    try {
      if (!["GET", "HEAD"].includes(request.method)) {
        const origin = request.headers.get("origin");
        const expected = process.env.APP_ORIGIN || new URL(request.url).origin;
        if (
          (origin && origin !== expected) ||
          request.headers.get("sec-fetch-site") === "cross-site"
        )
          fail(403, "This request must come from Filehub.");
      }
      return await handler(request, await context.params);
    } catch (error) {
      // Preserve Next.js request-time rendering signals before translating app errors.
      unstable_rethrow(error);
      if (error instanceof HttpError)
        return json({ error: error.message }, error.status);
      if ((error as { code?: string }).code === "23505")
        return json({ error: "This record already exists." }, 409);
      // SDK errors may contain signed URLs; do not log messages or request objects.
      console.error(
        "Filehub request failed:",
        error instanceof Error ? error.name : "UnknownError",
      );
      return json({ error: "Something went wrong. Please try again." }, 500);
    }
  };
}

export function authenticatedRoute<P extends Params = Params>(
  handler: (request: Request, params: P, user: User) => Promise<Response>,
) {
  return apiRoute<P>(async (request, params) =>
    handler(request, params, await requireUser()),
  );
}
