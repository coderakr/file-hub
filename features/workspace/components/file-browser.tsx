import { formatBytes } from "@/lib/types";
import { MoreHorizontal, RotateCcw, ShieldCheck, Trash2 } from "lucide-react";

import { EmptyFiles } from "@/features/workspace/components/empty-files";
import { FileFilters } from "@/features/workspace/components/file-filters";
import { FileIcon } from "@/features/workspace/components/file-icon";
import { FileTable } from "@/features/workspace/components/file-table";
import { FileToolbar } from "@/features/workspace/components/file-toolbar";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function FileBrowser() {
  const {
    showFilters,
    selected,
    busy,
    bulkTrash,
    view,
    setSelected,
    layout,
    files,
    openModal,
  } = useWorkspaceContext();
  return (
    <div className="file-section" id="file-list">
      <FileToolbar />
      {showFilters && <FileFilters />}
      {selected.length > 0 && (
        <div className="selection-bar">
          <span>{selected.length} selected</span>
          <button disabled={busy} onClick={() => void bulkTrash()}>
            {view === "Trash" ? <RotateCcw size={14} /> : <Trash2 size={14} />}{" "}
            {view === "Trash" ? "Restore" : "Move to trash"}
          </button>
          <button onClick={() => setSelected([])}>Clear selection</button>
        </div>
      )}
      <div className={layout === "list" ? "file-table-wrap" : "file-grid"}>
        {layout === "list" ? (
          <FileTable />
        ) : (
          files.map((file) => (
            <div key={file.id} className="file-grid-card">
              <button
                className="grid-file-preview"
                onClick={() => openModal("details", file)}
              >
                <FileIcon file={file} large />
                <span>{file.name.split(".").pop()?.toUpperCase()}</span>
              </button>
              <div className="grid-file-info">
                <button onClick={() => openModal("details", file)}>
                  <strong>{file.name}</strong>
                  <small>
                    {formatBytes(file.size)} · {file.category}
                  </small>
                </button>
                <button
                  className="icon-button"
                  onClick={() => openModal("details", file)}
                  aria-label={`Details for ${file.name}`}
                >
                  <MoreHorizontal size={18} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
      {!files.length && <EmptyFiles />}
      <div className="table-footer">
        <span>
          {files.length
            ? `Showing ${files.length} ${files.length === 1 ? "file" : "files"}`
            : "Your space, your pace"}
        </span>
        <span>
          <ShieldCheck size={13} /> Private by default
        </span>
      </div>
    </div>
  );
}
