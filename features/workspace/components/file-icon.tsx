import { type FileItem } from "@/lib/types";
import {
  FileArchive,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Video,
} from "lucide-react";

export function FileIcon({
  file,
  large = false,
}: {
  file: FileItem;
  large?: boolean;
}) {
  const ext = file.name.split(".").pop()?.toLowerCase();
  const Icon =
    file.category === "Images"
      ? ImageIcon
      : file.category === "Videos"
        ? Video
        : ext === "csv"
          ? FileSpreadsheet
          : ext === "zip"
            ? FileArchive
            : FileText;
  const color =
    file.category === "Images"
      ? "purple"
      : file.category === "Videos"
        ? "blue"
        : ext === "csv"
          ? "green"
          : ext === "pdf"
            ? "red"
            : "blue";
  return (
    <span className={`file-icon ${color} ${large ? "large" : ""}`}>
      <Icon size={large ? 28 : 20} strokeWidth={1.65} />
    </span>
  );
}
