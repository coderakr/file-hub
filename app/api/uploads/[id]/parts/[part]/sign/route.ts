import { authenticatedRoute, json } from "@/lib/server/http";
import { authorizePart } from "@/lib/server/services/uploads";
export const maxDuration = 60;
export const POST = authenticatedRoute<{ id: string; part: string }>(
  async (request, params, user) =>
    json(await authorizePart(user, params.id, Number(params.part))),
);
