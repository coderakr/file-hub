import { ArrowUpRight, FolderPlus, Plus } from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function WorkspaceHeading() {
  const { heading, activeFolder, setFolder, view, openModal } =
    useWorkspaceContext();
  return (
    <div className="page-heading">
      <div>
        <div className="page-eyebrow">
          A LITTLE SPACE. ENDLESS POSSIBILITIES.
        </div>
        <h1>
          {heading}
          {activeFolder && (
            <button className="back-link" onClick={() => setFolder(null)}>
              Back to all files <ArrowUpRight size={13} />
            </button>
          )}
        </h1>
        <p>
          {view === "My files"
            ? "Your ideas, projects, and everyday essentials. All together."
            : view === "Recent"
              ? "Pick up right where you left off."
              : view === "Starred"
                ? "Keep the things you love a little closer."
                : view === "Trash"
                  ? "A second chance for files you no longer need."
                  : "Good work is even better together."}
        </p>
      </div>
      <div className="heading-actions">
        <button
          className="button secondary-button"
          onClick={() => openModal("folder")}
        >
          <FolderPlus size={17} />
          New folder
        </button>
        <button
          className="button primary-button"
          onClick={() => openModal("upload")}
        >
          <Plus size={19} />
          Upload files
        </button>
      </div>
    </div>
  );
}
