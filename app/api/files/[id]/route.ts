import { handleFile } from "@/lib/server/handlers/files";
import { authenticatedRoute } from "@/lib/server/http";
const handle = authenticatedRoute<{ id: string }>(
  async (request, { id }, user) => handleFile(request, user, id, undefined),
);
export { handle as DELETE, handle as PATCH };
