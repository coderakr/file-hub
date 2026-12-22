import { uploadFile } from "@/lib/client/uploads";
import { useRef, useState } from "react";
import type { UploadJob } from "../types";

type Options = {
  canUpload: boolean;
  onSignInRequired: () => void;
  folder: string | null;
  onStart: () => void;
  refresh: () => Promise<void>;
  notify: (message: string) => void;
};

export function useFileUploads({
  canUpload,
  onSignInRequired,
  folder,
  onStart,
  refresh,
  notify,
}: Options) {
  const [jobs, setJobs] = useState<UploadJob[]>([]);
  const fileInput = useRef<HTMLInputElement>(null);
  const uploading = useRef(false);

  async function uploadFiles(list: FileList | File[] | null) {
    if (!list?.length) return;
    if (!canUpload) {
      if (fileInput.current) fileInput.current.value = "";
      onSignInRequired();
      return;
    }
    if (uploading.current)
      return notify("Wait for the current uploads to finish.");
    uploading.current = true;
    onStart();
    const chosen = Array.from(list);
    setJobs(
      chosen.map((file) => ({
        name: file.name,
        progress: 0,
        status: "uploading",
      })),
    );
    const updateJob = (index: number, update: Partial<UploadJob>) => {
      setJobs((previous) =>
        previous.map((job, i) => (i === index ? { ...job, ...update } : job)),
      );
    };
    try {
      for (const [index, file] of chosen.entries()) {
        try {
          await uploadFile(file, folder, (progress) =>
            updateJob(index, { progress }),
          );
          updateJob(index, { progress: 100, status: "done" });
        } catch (error) {
          updateJob(index, {
            status: "error",
            error: (error as Error).message,
          });
        }
      }
      // A failed workspace refresh must not turn a successfully stored file into an error.
      await refresh().catch(() =>
        notify("Files uploaded. Refresh the page to update your list."),
      );
    } finally {
      uploading.current = false;
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  return { jobs, setJobs, fileInput, uploadFiles };
}
