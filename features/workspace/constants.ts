import { type Category } from "@/lib/types";
import {
  Clock3,
  Files,
  FileText,
  Folder,
  Image as ImageIcon,
  Star,
  Trash2,
  Users,
  Video,
} from "lucide-react";
import type { View } from "./types";
export const categories: {
  name: Category;
  icon: typeof FileText;
  color: string;
}[] = [
  { name: "Documents", icon: FileText, color: "orange" },
  { name: "Images", icon: ImageIcon, color: "purple" },
  { name: "Videos", icon: Video, color: "blue" },
  { name: "Other", icon: Files, color: "green" },
];
export const navItems: { name: View; icon: typeof Folder }[] = [
  { name: "My files", icon: Folder },
  { name: "Recent", icon: Clock3 },
  { name: "Starred", icon: Star },
  { name: "Shared with me", icon: Users },
  { name: "Trash", icon: Trash2 },
];
