import { formatBytes } from "@/lib/types";
import { Download, Link2, RotateCcw } from "lucide-react";

import { FileIcon } from "@/features/workspace/components/file-icon";
import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function DetailsDialog() {
  const { modal, activeFile, closeModal, mutate, download, openModal } =
    useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "details" && activeFile && (
        <ModalShell
          title="A closer look"
          subtitle="File details"
          onClose={closeModal}
        >
          <div
            className={`detail-preview ${activeFile.category.toLowerCase()}`}
          >
            <FileIcon file={activeFile} large />
            <h3>{activeFile.name}</h3>
            <span>{activeFile.category}</span>
          </div>
          <div className="setting-row">
            <span>File size</span>
            <strong>{formatBytes(activeFile.size)}</strong>
          </div>
          <div className="setting-row">
            <span>Added</span>
            <strong>
              {new Date(activeFile.created).toLocaleDateString("en-US", {
                dateStyle: "medium",
              })}
            </strong>
          </div>
          <div className="setting-row">
            <span>Owner</span>
            <strong>
              {activeFile.permission === "owner" ? "You" : activeFile.ownerName}
            </strong>
          </div>
          <div className="setting-row">
            <span>Access</span>
            <strong>
              {activeFile.permission === "owner"
                ? "Full access"
                : activeFile.permission === "editor"
                  ? "Can view & rename"
                  : "Can view & download"}
            </strong>
          </div>
          {activeFile.sample && (
            <p className="form-footnote">
              A sample file to help you feel at home. Yours to keep or remove.
            </p>
          )}
          <div className="modal-actions">
            {activeFile.deleted ? (
              <button
                className="button primary-button"
                onClick={() => {
                  void mutate(
                    `files/${activeFile.id}`,
                    { deleted: false },
                    "File restored.",
                  );
                  closeModal();
                }}
              >
                <RotateCcw size={16} />
                Restore file
              </button>
            ) : (
              <>
                <button
                  className="button secondary-button"
                  onClick={() => void download(activeFile)}
                >
                  <Download size={16} />
                  Download
                </button>
                {activeFile.permission === "owner" && (
                  <button
                    className="button primary-button"
                    onClick={() => openModal("share", activeFile)}
                  >
                    <Link2 size={16} />
                    Share file
                  </button>
                )}
              </>
            )}
          </div>
        </ModalShell>
      )}{" "}
    </>
  );
}
