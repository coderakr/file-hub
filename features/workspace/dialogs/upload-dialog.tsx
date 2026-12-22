import { formatBytes } from "@/lib/types";
import { ShieldCheck, Upload } from "lucide-react";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function UploadDialog() {
  const { modal, activeFolder, closeModal, fileInput, quota, used } =
    useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "upload" && (
        <ModalShell
          title="A little room for your files"
          subtitle={`Upload to ${activeFolder?.name || "My files"}. We’ll take care of the rest.`}
          onClose={closeModal}
        >
          <button
            className="upload-dropzone"
            onClick={() => fileInput.current?.click()}
          >
            <span>
              <Upload size={28} />
            </span>
            <strong>Drag & drop your files here</strong>
            <p>
              or <em>browse files</em> to find something good
            </p>
            <small>Any file type · 100 MB total storage per account</small>
          </button>
          <div className="upload-modal-footer">
            <ShieldCheck size={16} />
            <span>Private by default. Share only when you’re ready.</span>
          </div>
          <p className="quota-caption">
            {formatBytes(Math.max(0, quota - used))} available in your
            workspace.
          </p>
        </ModalShell>
      )}{" "}
    </>
  );
}
