import { fail } from "@/lib/server/errors";
import { handleAuth } from "@/lib/server/handlers/auth";
import { apiRoute } from "@/lib/server/http";
export const maxDuration = 60;
export const POST = apiRoute<{ action: string }>(
  async (request, { action }) => {
    if (!["guest", "login", "register", "logout"].includes(action))
      fail(404, "Not found.");
    return handleAuth(request, action);
  },
);
