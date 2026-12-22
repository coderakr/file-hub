import { api } from "@/lib/client/api";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function RenameDialog() {
  const {
    modal,
    activeFile,
    closeModal,
    formAction,
    refresh,
    setModal,
    notify,
    error,
    busy,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "rename" && activeFile && (
        <ModalShell
          title="A fresh name"
          subtitle="Give this file a name that feels right."
          onClose={closeModal}
        >
          <form
            onSubmit={(e) =>
              void formAction(e, async (data) => {
                await api(`files/${activeFile.id}`, {
                  method: "PATCH",
                  body: JSON.stringify({ name: data.get("name") }),
                });
                await refresh();
                setModal(null);
                notify("File renamed.");
              })
            }
          >
            <label className="field-label">
              File name
              <input
                name="name"
                defaultValue={activeFile.name}
                maxLength={180}
                required
                autoFocus
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button
                className="button secondary-button"
                type="button"
                onClick={closeModal}
              >
                Cancel
              </button>
              <button className="button primary-button" disabled={busy}>
                Save name
              </button>
            </div>
          </form>
        </ModalShell>
      )}{" "}
    </>
  );
}
