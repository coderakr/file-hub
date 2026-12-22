import { api } from "@/lib/client/api";
import { Folder } from "lucide-react";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function MoveDialog() {
  const {
    modal,
    activeFile,
    closeModal,
    formAction,
    refresh,
    setModal,
    notify,
    workspace,
    error,
    busy,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "move" && activeFile && (
        <ModalShell
          title="Find a new home"
          subtitle={activeFile.name}
          onClose={closeModal}
        >
          <form
            onSubmit={(e) =>
              void formAction(e, async (data) => {
                await api(`files/${activeFile.id}`, {
                  method: "PATCH",
                  body: JSON.stringify({ folder: data.get("folder") || null }),
                });
                await refresh();
                setModal(null);
                notify("File moved.");
              })
            }
          >
            <label className="field-label">
              Move to
              <select name="folder" defaultValue={activeFile.folder || ""}>
                <option value="">My files (no folder)</option>
                {workspace?.folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button className="button primary-button" disabled={busy}>
                <Folder size={16} />
                Move file
              </button>
            </div>
          </form>
        </ModalShell>
      )}{" "}
    </>
  );
}
