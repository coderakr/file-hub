import { getWorkspace } from "@/lib/server/handlers/workspace";
import { authenticatedRoute } from "@/lib/server/http";
export const GET = authenticatedRoute(async (_request, _params, user) =>
  getWorkspace(user),
);
