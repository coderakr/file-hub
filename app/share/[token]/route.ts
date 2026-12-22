import { query } from "@/lib/server/db";
import { signedDownload } from "@/lib/server/storage";
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  const [file] = await query(
    "SELECT f.object_key,f.name,s.expires FROM filehub.shares s JOIN filehub.files f ON f.id=s.file_id WHERE s.token=$1 AND s.expires>$2 AND NOT f.deleted",
    [token, Date.now()],
  );
  if (!file)
    return new Response(
      "This sharing link has expired or was revoked. Ask the owner for a new link.",
      {
        status: 404,
        headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" },
      },
    );
  const remaining = Math.max(
    1,
    Math.min(60, Math.floor((Number(file.expires) - Date.now()) / 1000)),
  );
  return new Response(null, {
    status: 302,
    headers: {
      Location: await signedDownload(file.object_key, file.name, remaining),
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
