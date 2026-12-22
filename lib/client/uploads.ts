import { api } from "./api";

/** Only JSON metadata goes through Next.js; Blob bodies go straight to S3. */
export async function uploadFile(
  file: File,
  folder: string | null,
  onProgress: (percent: number) => void,
) {
  const upload = await api<{ id: string; chunkSize: number }>("uploads", {
    method: "POST",
    body: JSON.stringify({
      name: file.name,
      size: file.size,
      mime: file.type,
      folder,
    }),
  });
  try {
    const count = Math.ceil(file.size / upload.chunkSize);
    for (let part = 1; part <= count; part++) {
      const chunk = file.slice(
        (part - 1) * upload.chunkSize,
        part * upload.chunkSize,
      );
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          // A new URL on each retry also handles expired signatures.
          const { url } = await api<{ url: string }>(
            `uploads/${upload.id}/parts/${part}/sign`,
            { method: "POST" },
          );
          const response = await fetch(url, {
            method: "PUT",
            body: chunk,
            credentials: "omit",
            referrerPolicy: "no-referrer",
          });
          if (!response.ok)
            throw new Error(
              `Storage upload failed (${response.status}). Please retry.`,
            );
          break;
        } catch (error) {
          if (attempt === 2) {
            if (error instanceof TypeError)
              throw new Error(
                "Could not reach storage. Check your connection and the bucket's allowed origins (CORS).",
              );
            throw error;
          }
          await new Promise((resolve) =>
            setTimeout(resolve, 400 * 2 ** attempt),
          );
        }
      }
      onProgress(Math.round((part / count) * 95));
    }
    // Completion is idempotent, including if the first response was lost.
    try {
      await api(`uploads/${upload.id}/complete`, { method: "POST" });
    } catch {
      await api(`uploads/${upload.id}/complete`, { method: "POST" });
    }
    onProgress(100);
  } catch (error) {
    await api(`uploads/${upload.id}`, { method: "DELETE" }).catch(() => {
      // Daily cleanup releases reservations if the browser loses connectivity.
    });
    throw error;
  }
}
