import { formatBytes } from "@/lib/types";
import {
  ArrowDown,
  LockKeyhole,
  MoreHorizontal,
  Star,
  Users,
} from "lucide-react";

import { FileIcon } from "@/features/workspace/components/file-icon";
import { FileMenu } from "@/features/workspace/components/file-menu";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function FileTable() {
  const {
    files,
    selected,
    setSelected,
    setSort,
    sort,
    openModal,
    setMenu,
    menu,
  } = useWorkspaceContext();
  return (
    <table className="file-table">
      <thead>
        <tr>
          <th className="checkbox-cell">
            <input
              type="checkbox"
              aria-label="Select all files"
              checked={
                files.length > 0 &&
                files
                  .filter((f) => f.permission === "owner")
                  .every((f) => selected.includes(f.id))
              }
              onChange={(e) =>
                setSelected(
                  e.target.checked
                    ? files
                        .filter((f) => f.permission === "owner")
                        .map((f) => f.id)
                    : [],
                )
              }
            />
          </th>
          <th>
            <button
              onClick={() => setSort(sort === "name" ? "newest" : "name")}
            >
              Name <ArrowDown size={12} />
            </button>
          </th>
          <th className="size-cell">File size</th>
          <th className="date-cell">
            <button onClick={() => setSort("newest")}>
              Last modified <ArrowDown size={12} />
            </button>
          </th>
          <th className="sharing-cell">Sharing</th>
          <th className="more-cell" />
        </tr>
      </thead>
      <tbody>
        {files.map((file) => (
          <tr
            key={file.id}
            className={selected.includes(file.id) ? "row-selected" : ""}
          >
            <td className="checkbox-cell">
              <input
                type="checkbox"
                aria-label={`Select ${file.name}`}
                disabled={file.permission !== "owner"}
                checked={selected.includes(file.id)}
                onChange={(e) =>
                  setSelected((prev) =>
                    e.target.checked
                      ? [...prev, file.id]
                      : prev.filter((id) => id !== file.id),
                  )
                }
              />
            </td>
            <td>
              <button
                className="file-name"
                onClick={() => openModal("details", file)}
              >
                <FileIcon file={file} />
                <span>{file.name}</span>
                {file.starred && <Star className="starred-icon" size={12} />}
              </button>
            </td>
            <td className="size-cell">{formatBytes(file.size)}</td>
            <td className="date-cell">
              {new Date(file.created).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </td>
            <td className="sharing-cell">
              <span
                className={`sharing-pill ${file.shared ? "is-shared" : ""}`}
              >
                {file.shared ? <Users size={12} /> : <LockKeyhole size={11} />}{" "}
                {file.shared ? "Shared" : "Only you"}
              </span>
            </td>
            <td className="more-cell">
              <div className="file-menu-wrap">
                <button
                  className="icon-button more-button"
                  aria-label={`Actions for ${file.name}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenu(menu === file.id ? null : file.id);
                  }}
                >
                  <MoreHorizontal size={19} />
                </button>
                {menu === file.id && (
                  <div
                    className="file-menu"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <FileMenu file={file} />
                  </div>
                )}
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
