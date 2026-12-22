import { categories } from "@/features/workspace/constants";
import { formatBytes } from "@/lib/types";
import { ArrowRight, HardDrive, Trash2 } from "lucide-react";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function StorageDialog() {
  const {
    modal,
    closeModal,
    used,
    quota,
    percentage,
    storedFiles,
    navigate,
    workspace,
    setAuthMode,
    openModal,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "storage" && (
        <ModalShell
          title="Room for what matters"
          subtitle="Your storage, at a glance."
          onClose={closeModal}
        >
          <div className="storage-total">
            <HardDrive size={28} />
            <strong>
              {formatBytes(used)}
              <span> / {formatBytes(quota)}</span>
            </strong>
            <p>
              {percentage < 0.1 ? "< 0.1" : percentage.toFixed(1)}% of your
              storage used
            </p>
          </div>
          <div className="storage-meter big">
            <span style={{ width: `${Math.max(percentage, 1)}%` }} />
          </div>
          {categories.map(({ name, icon: Icon, color }) => (
            <div className="setting-row" key={name}>
              <span>
                <span className={`category-icon ${color}`}>
                  <Icon size={17} />
                </span>
                {name}
              </span>
              <strong>
                {formatBytes(
                  storedFiles
                    .filter((f) => f.category === name)
                    .reduce((s, f) => s + f.size, 0),
                )}
              </strong>
            </div>
          ))}
          <p className="form-footnote">
            Files in trash still count toward your storage. Permanently delete
            them to make more room.
          </p>
          <div className="modal-actions">
            <button
              className="button secondary-button"
              onClick={() => {
                navigate("Trash");
                closeModal();
              }}
            >
              <Trash2 size={16} />
              Review trash
            </button>
            {workspace?.user.guest && (
              <button
                className="button primary-button"
                onClick={() => {
                  setAuthMode("register");
                  openModal("auth");
                }}
              >
                Get 100 MB free <ArrowRight size={15} />
              </button>
            )}
          </div>
        </ModalShell>
      )}{" "}
    </>
  );
}
