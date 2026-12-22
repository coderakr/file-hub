import { authenticatedRoute, json } from "@/lib/server/http";
import { finishUpload } from "@/lib/server/services/uploads";
export const maxDuration = 60;
export const POST = authenticatedRoute<{ id: string }>(
  async (request, params, user) => json(await finishUpload(user, params.id)),
);
