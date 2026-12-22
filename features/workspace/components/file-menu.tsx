import { type FileItem } from "@/lib/types";
import {
  Download,
  Eye,
  Folder,
  Link2,
  Pencil,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function FileMenu({ file }: { file: FileItem }) {
  const { mutate, setMenu, openModal, download } = useWorkspaceContext();
  return (
    <>
      {file.deleted ? (
        <>
          <button
            onClick={() => {
              void mutate(
                `files/${file.id}`,
                { deleted: false },
                "File restored.",
              );
              setMenu(null);
            }}
          >
            <RotateCcw size={15} />
            Restore
          </button>
          <button
            className="danger-text"
            onClick={() => openModal("delete", file)}
          >
            <Trash2 size={15} />
            Delete permanently
          </button>
        </>
      ) : (
        <>
          <button onClick={() => openModal("details", file)}>
            <Eye size={15} />
            File details
          </button>
          <button
            onClick={() => {
              void download(file);
              setMenu(null);
            }}
          >
            <Download size={15} />
            Download
          </button>
          {file.permission === "owner" && (
            <button onClick={() => openModal("share", file)}>
              <Link2 size={15} />
              Share file
            </button>
          )}
          {file.permission !== "viewer" && (
            <button onClick={() => openModal("rename", file)}>
              <Pencil size={15} />
              Rename
            </button>
          )}
          {file.permission === "owner" && (
            <>
              <button
                onClick={() => {
                  void mutate(
                    `files/${file.id}`,
                    { starred: !file.starred },
                    file.starred
                      ? "Removed from starred."
                      : "Added to your favorites.",
                  );
                  setMenu(null);
                }}
              >
                <Star size={15} />
                {file.starred ? "Remove star" : "Add to starred"}
              </button>
              <button onClick={() => openModal("move", file)}>
                <Folder size={15} />
                Move to folder
              </button>
              <div className="menu-divider" />
              <button
                className="danger-text"
                onClick={() => {
                  void mutate(
                    `files/${file.id}`,
                    { deleted: true },
                    "File moved to trash.",
                  );
                  setMenu(null);
                }}
              >
                <Trash2 size={15} />
                Move to trash
              </button>
            </>
          )}
        </>
      )}
    </>
  );
}
