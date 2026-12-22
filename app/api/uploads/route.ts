import { authenticatedRoute, body, json } from "@/lib/server/http";
import { startUpload } from "@/lib/server/services/uploads";
export const maxDuration = 60;
export const POST = authenticatedRoute(async (request, params, user) =>
  json(await startUpload(user, await body(request))),
);
