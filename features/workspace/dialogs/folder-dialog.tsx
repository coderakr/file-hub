import { api } from "@/lib/client/api";
import { Check, FolderPlus, LoaderCircle } from "lucide-react";

import { FolderArt } from "@/features/workspace/components/folder-art";
import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function FolderDialog() {
  const {
    modal,
    closeModal,
    formAction,
    folderColor,
    refresh,
    setModal,
    notify,
    setFolderColor,
    error,
    busy,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "folder" && (
        <ModalShell
          title="A place for something new"
          subtitle="Keep related ideas together in a folder."
          onClose={closeModal}
        >
          <form
            onSubmit={(e) =>
              void formAction(e, async (data) => {
                await api("folders", {
                  method: "POST",
                  body: JSON.stringify({
                    name: data.get("name"),
                    color: folderColor,
                  }),
                });
                await refresh();
                setModal(null);
                notify("Your new folder is ready.");
              })
            }
          >
            <label className="field-label">
              Folder name
              <input
                name="name"
                placeholder="e.g. My next big idea"
                maxLength={180}
                required
                autoFocus
              />
            </label>
            <label className="field-label">Folder color</label>
            <div className="color-picker">
              {["green", "blue", "purple", "orange"].map((color) => (
                <button
                  type="button"
                  key={color}
                  className={`${color} ${folderColor === color ? "selected" : ""}`}
                  aria-label={`${color} folder`}
                  onClick={() => setFolderColor(color)}
                >
                  <FolderArt color={color} />
                  {folderColor === color && <Check size={13} />}
                </button>
              ))}
            </div>
            {error && <p className="form-error">{error}</p>}
            <div className="modal-actions">
              <button
                type="button"
                className="button secondary-button"
                onClick={closeModal}
              >
                Cancel
              </button>
              <button disabled={busy} className="button primary-button">
                {busy ? (
                  <LoaderCircle size={16} className="spin" />
                ) : (
                  <FolderPlus size={16} />
                )}
                Create folder
              </button>
            </div>
          </form>
        </ModalShell>
      )}{" "}
    </>
  );
}
