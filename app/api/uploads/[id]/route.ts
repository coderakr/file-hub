import { authenticatedRoute, json } from "@/lib/server/http";
import { cancelUpload } from "@/lib/server/services/uploads";
export const maxDuration = 60;
export const DELETE = authenticatedRoute<{ id: string }>(
  async (request, params, user) => json(await cancelUpload(user, params.id)),
);
