import { handleFile } from "@/lib/server/handlers/files";
import { authenticatedRoute } from "@/lib/server/http";
const handle = authenticatedRoute<{ id: string }>(
  async (request, { id }, user) => handleFile(request, user, id, "permissions"),
);
export { handle as DELETE, handle as GET, handle as POST };
