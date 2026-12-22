import { currentUser } from "@/lib/server/auth";
import { apiRoute, json } from "@/lib/server/http";
export const GET = apiRoute(async () => json({ user: await currentUser() }));
