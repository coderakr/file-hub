import { Check, Folder, Upload, Users } from "lucide-react";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function HelpDialog() {
  const { modal, closeModal } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "help" && (
        <ModalShell
          title="Welcome to your personal cloud"
          subtitle="A few little things to help you feel at home."
          onClose={closeModal}
        >
          <div className="help-item">
            <span className="category-icon green">
              <Upload size={21} />
            </span>
            <div>
              <h3>Bring your ideas along</h3>
              <p>
                Sign in, then drag files onto the page or choose Upload files.
                Each account has 100 MB of storage. Large files transfer in
                smaller, retryable parts.
              </p>
            </div>
          </div>
          <div className="help-item">
            <span className="category-icon orange">
              <Folder size={21} />
            </span>
            <div>
              <h3>Give everything a place</h3>
              <p>
                Create folders, star your favorites, and find exactly what you
                need with search. Press ⌘/Ctrl + K to jump there.
              </p>
            </div>
          </div>
          <div className="help-item">
            <span className="category-icon purple">
              <Users size={21} />
            </span>
            <div>
              <h3>Share a little inspiration</h3>
              <p>
                Create an expiring download link, or give an existing account
                permission to view or rename a file.
              </p>
            </div>
          </div>
          <button
            className="button primary-button full-width"
            onClick={closeModal}
          >
            I feel right at home <Check size={16} />
          </button>
        </ModalShell>
      )}{" "}
    </>
  );
}
