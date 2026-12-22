import { ArrowRight, Folder, LoaderCircle, Search, Trash2 } from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function EmptyFiles() {
  const { loading, view, search, setSearch, navigate, openModal } =
    useWorkspaceContext();
  return (
    <div className="empty-state">
      <span>
        {loading ? (
          <LoaderCircle className="spin" size={27} />
        ) : view === "Trash" ? (
          <Trash2 size={27} />
        ) : search ? (
          <Search size={27} />
        ) : (
          <Folder size={29} />
        )}
      </span>
      <h3>
        {loading
          ? "Making room for your ideas…"
          : search
            ? "No files found"
            : view === "Trash"
              ? "Nothing in the trash"
              : view === "Starred"
                ? "Your favorites belong here"
                : view === "Shared with me"
                  ? "A little room for collaboration"
                  : "A fresh start"}
      </h3>
      <p>
        {loading
          ? "Connecting your personal cloud."
          : search
            ? "Try another name or clear your filters."
            : view === "Starred"
              ? "Star a file from its menu to keep it close."
              : view === "Shared with me"
                ? "Files shared with your account will appear here."
                : "Everything has a place. Add a file to get started."}
      </p>
      {!loading && (
        <button
          className="text-button"
          onClick={() =>
            search
              ? setSearch("")
              : view === "Starred" ||
                  view === "Trash" ||
                  view === "Shared with me"
                ? navigate("My files")
                : openModal("upload")
          }
        >
          {search
            ? "Clear search"
            : view !== "My files"
              ? "Back to my files"
              : "Upload your first file"}{" "}
          <ArrowRight size={14} />
        </button>
      )}
    </div>
  );
}
