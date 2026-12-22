import { createFolder } from "@/lib/server/handlers/folders";
import { authenticatedRoute } from "@/lib/server/http";
export const POST = authenticatedRoute(async (request, _params, user) =>
  createFolder(request, user),
);
