export type Category = "Documents" | "Images" | "Videos" | "Other";
export type FileItem = {
  id: string;
  name: string;
  size: number;
  mime: string;
  category: Category;
  folder: string | null;
  starred: boolean;
  deleted: boolean;
  created: string;
  owner: string;
  ownerName: string;
  shared: boolean;
  permission: "owner" | "editor" | "viewer";
  sample?: boolean;
};
export type FolderItem = {
  id: string;
  name: string;
  color: string;
  count: number;
  size: number;
};
export type User = {
  id: string;
  name: string;
  email: string | null;
  guest: boolean;
  quota: number;
};
export type Activity = {
  id: string;
  action: string;
  name: string;
  created: string;
};
export type Workspace = {
  user: User;
  files: FileItem[];
  folders: FolderItem[];
  activity: Activity[];
  used: number;
  storage: "s3";
};
export function formatBytes(bytes: number) {
  if (bytes === 0) return "0 KB";
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), 3);
  return `${parseFloat((bytes / 1024 ** i).toFixed(i < 2 ? 0 : 1))} ${["B", "KB", "MB", "GB"][i]}`;
}
export function categoryOf(mime: string, name: string): Category {
  if (mime.startsWith("image/")) return "Images";
  if (mime.startsWith("video/")) return "Videos";
  if (
    /pdf|text|document|sheet|presentation/.test(mime) ||
    /\.(docx?|xlsx?|pptx?|csv|md|txt)$/i.test(name)
  )
    return "Documents";
  return "Other";
}
