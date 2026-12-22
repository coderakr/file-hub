import { categories } from "@/features/workspace/constants";
import { initials } from "@/features/workspace/format";
import { formatBytes } from "@/lib/types";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronRight,
  LockKeyhole,
  Plus,
} from "lucide-react";

import { BannerArt } from "@/features/workspace/components/banner-art";
import { FolderArt } from "@/features/workspace/components/folder-art";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function WorkspaceOverview() {
  const {
    view,
    folder,
    search,
    openModal,
    ownedFiles,
    category,
    setCategory,
    workspace,
    setFolder,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {view === "My files" && !folder && !search && (
        <>
          <div className="welcome-banner">
            <div className="welcome-copy">
              <span className="banner-eyebrow">
                <span /> YOUR PERSONAL CLOUD
              </span>
              <h2>
                Big ideas.
                <br />
                Safe keeping.
              </h2>
              <p>A home for your files. Room for what’s next.</p>
              <button onClick={() => openModal("upload")}>
                Make yourself at home <ArrowRight size={15} />
              </button>
            </div>
            <BannerArt />
          </div>
          <div className="categories">
            {categories.map(({ name, icon: Icon, color }) => {
              const items = ownedFiles.filter((f) => f.category === name);
              return (
                <button
                  key={name}
                  className={`category-card ${category === name ? "selected" : ""}`}
                  onClick={() => setCategory(category === name ? null : name)}
                >
                  <span className={`category-icon ${color}`}>
                    <Icon size={21} strokeWidth={1.6} />
                  </span>
                  <span className="category-title">{name}</span>
                  <span className="category-meta">
                    {items.length} files <span>·</span>{" "}
                    {formatBytes(items.reduce((s, f) => s + f.size, 0))}
                  </span>
                  <ChevronRight className="category-arrow" size={15} />
                </button>
              );
            })}
          </div>
          <div className="section-heading">
            <h2>
              Quick access{" "}
              <span className="section-counter">
                {workspace?.folders.length || 4}
              </span>
            </h2>
            <button className="text-button" onClick={() => openModal("folder")}>
              New folder <Plus size={14} />
            </button>
          </div>
          <div className="folders-grid">
            {(
              workspace?.folders || [
                {
                  id: "1",
                  name: "Brand assets",
                  color: "green",
                  count: 0,
                  size: 0,
                },
                {
                  id: "2",
                  name: "Design projects",
                  color: "blue",
                  count: 0,
                  size: 0,
                },
                {
                  id: "3",
                  name: "Documents",
                  color: "orange",
                  count: 0,
                  size: 0,
                },
                {
                  id: "4",
                  name: "Marketing",
                  color: "purple",
                  count: 0,
                  size: 0,
                },
              ]
            ).map((f) => (
              <button
                className="folder-card"
                key={f.id}
                onClick={() => {
                  if (workspace) {
                    setFolder(f.id);
                    setCategory(null);
                  }
                }}
              >
                <div className="folder-top">
                  <FolderArt color={f.color} />
                  <ArrowUpRight size={15} />
                </div>
                <strong>{f.name}</strong>
                <div className="folder-meta">
                  <span>{f.count} files</span>
                  <span>{formatBytes(f.size)}</span>
                </div>
                <div className="folder-bottom">
                  <span className={`mini-avatar ${f.color}`}>
                    {initials(workspace?.user.name || "Alex Morgan")}
                  </span>
                  <span>Only you</span>
                  <LockKeyhole size={12} />
                </div>
              </button>
            ))}
          </div>
        </>
      )}{" "}
    </>
  );
}
