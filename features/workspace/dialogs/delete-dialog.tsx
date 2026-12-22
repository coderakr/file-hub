import { api } from "@/lib/client/api";
import { Trash2 } from "lucide-react";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function DeleteDialog() {
  const {
    modal,
    activeFile,
    closeModal,
    error,
    busy,
    setBusy,
    refresh,
    setModal,
    notify,
    setError,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "delete" && activeFile && (
        <ModalShell
          title="Say goodbye for good?"
          subtitle={`Permanently delete ${activeFile.name}`}
          onClose={closeModal}
        >
          <p className="subtle">
            This file and its sharing links will be permanently removed. This
            action can’t be undone.
          </p>
          {error && <p className="form-error">{error}</p>}
          <div className="modal-actions">
            <button className="button secondary-button" onClick={closeModal}>
              Keep file
            </button>
            <button
              className="button danger-button"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await api(`files/${activeFile.id}`, { method: "DELETE" });
                  await refresh();
                  setModal(null);
                  notify("File permanently deleted.");
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              <Trash2 size={16} />
              Delete permanently
            </button>
          </div>
        </ModalShell>
      )}{" "}
    </>
  );
}
