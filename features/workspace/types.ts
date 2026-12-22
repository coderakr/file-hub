export type View =
  "My files" | "Recent" | "Starred" | "Shared with me" | "Trash";
export type Modal =
  | "folder"
  | "upload"
  | "auth"
  | "account"
  | "help"
  | "storage"
  | "share"
  | "details"
  | "rename"
  | "delete"
  | "move"
  | null;
export type UploadJob = {
  name: string;
  progress: number;
  status: "uploading" | "done" | "error";
  error?: string;
};
