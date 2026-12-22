"use client";
import { CheckCircle2, Cloud, Upload, X } from "lucide-react";

import { FileBrowser } from "@/features/workspace/components/file-browser";
import { Sidebar } from "@/features/workspace/components/sidebar";
import { Topbar } from "@/features/workspace/components/topbar";
import { UploadProgress } from "@/features/workspace/components/upload-progress";
import { WorkspaceHeading } from "@/features/workspace/components/workspace-heading";
import { WorkspaceInsights } from "@/features/workspace/components/workspace-insights";
import { WorkspaceOverview } from "@/features/workspace/components/workspace-overview";
import { AccountDialog } from "@/features/workspace/dialogs/account-dialog";
import { AuthDialog } from "@/features/workspace/dialogs/auth-dialog";
import { DeleteDialog } from "@/features/workspace/dialogs/delete-dialog";
import { DetailsDialog } from "@/features/workspace/dialogs/details-dialog";
import { FolderDialog } from "@/features/workspace/dialogs/folder-dialog";
import { HelpDialog } from "@/features/workspace/dialogs/help-dialog";
import { MoveDialog } from "@/features/workspace/dialogs/move-dialog";
import { RenameDialog } from "@/features/workspace/dialogs/rename-dialog";
import { ShareDialog } from "@/features/workspace/dialogs/share-dialog";
import { StorageDialog } from "@/features/workspace/dialogs/storage-dialog";
import { UploadDialog } from "@/features/workspace/dialogs/upload-dialog";
import { WorkspaceProvider, useWorkspaceContext } from "./workspace-context";
export function WorkspaceDashboard() {
  return (
    <WorkspaceProvider>
      <DashboardContent />
    </WorkspaceProvider>
  );
}
function DashboardContent() {
  const {
    setDragging,
    uploadFiles,
    mobileNav,
    setMobileNav,
    loadError,
    initialize,
    loading,
    fileInput,
    dragging,
    toast,
    setToast,
  } = useWorkspaceContext();
  return (
    <div
      className="app-shell"
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes("Files")) setDragging(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node))
          setDragging(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        void uploadFiles(e.dataTransfer.files);
      }}
    >
      {mobileNav && (
        <div className="sidebar-scrim" onClick={() => setMobileNav(false)} />
      )}
      <Sidebar />
      <div className="main-shell">
        <Topbar />
        <main className="main-content">
          <WorkspaceHeading />
          {loadError && (
            <div className="error-banner">
              {loadError}
              <button onClick={() => void initialize()}>Try again</button>
            </div>
          )}
          <div className="content-columns">
            <section className="files-column">
              <WorkspaceOverview />
              <FileBrowser />
              <div className="content-footer">
                <span>
                  <span
                    className={`status-dot ${loading ? "connecting" : ""}`}
                  />
                  {loading
                    ? "Connecting to your cloud"
                    : loadError
                      ? "Connection needs attention"
                      : "All changes saved"}
                </span>
                <span>
                  A little peace of mind, built in. <Cloud size={14} />
                </span>
              </div>
            </section>
            <WorkspaceInsights />
          </div>
        </main>
      </div>
      <input
        ref={fileInput}
        type="file"
        multiple
        className="hidden"
        onChange={(e) => void uploadFiles(e.target.files)}
        aria-label="Choose files to upload"
      />
      {dragging && (
        <div className="drop-overlay">
          <div>
            <Upload size={45} />
            <h2>Drop something wonderful.</h2>
            <p>Your files will feel right at home.</p>
          </div>
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={15} />
          </button>
        </div>
      )}
      <UploadProgress />

      <UploadDialog />
      <FolderDialog />
      <AuthDialog />
      <AccountDialog />
      <StorageDialog />
      <ShareDialog />
      <DetailsDialog />
      <RenameDialog />
      <MoveDialog />
      <DeleteDialog />
      <HelpDialog />
    </div>
  );
}
