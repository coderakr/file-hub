import { initials } from "@/features/workspace/format";
import { api } from "@/lib/client/api";
import { formatBytes } from "@/lib/types";
import {
  ArrowRight,
  Cloud,
  HardDrive,
  LogOut,
  ShieldCheck,
} from "lucide-react";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function AccountDialog() {
  const {
    modal,
    closeModal,
    workspace,
    used,
    quota,
    setAuthMode,
    openModal,
    setWorkspace,
    setModal,
    setView,
    setFolder,
    setSearch,
    setCategory,
    setSelected,
    notify,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "account" && (
        <ModalShell
          title="Your little corner of the cloud"
          subtitle="Account & workspace settings"
          onClose={closeModal}
        >
          <div className="account-summary">
            <span className="avatar main-avatar">
              {initials(workspace?.user.name || "AM")}
            </span>
            <div>
              <h3>{workspace?.user.name}</h3>
              <p>
                {workspace?.user.email ||
                  "You’re exploring a private demo workspace"}
              </p>
            </div>
            <span className="plan-badge">
              {workspace?.user.guest ? "DEMO" : "PERSONAL"}
            </span>
          </div>
          <div className="setting-row">
            <span>
              <ShieldCheck size={18} /> Access
            </span>
            <strong>Private workspace</strong>
          </div>
          <div className="setting-row">
            <span>
              <HardDrive size={18} /> Storage
            </span>
            <strong>
              {formatBytes(used)} / {formatBytes(quota)}
            </strong>
          </div>
          <div className="setting-row">
            <span>
              <Cloud size={18} /> Connected services
            </span>
            <strong>Neon Postgres + Object Storage</strong>
          </div>
          {workspace?.user.guest ? (
            <div className="account-cta">
              <p>
                Create an account or sign in to upload files. Every account
                includes 100 MB of storage.
              </p>
              <button
                className="button primary-button"
                onClick={() => {
                  setAuthMode("register");
                  openModal("auth");
                }}
              >
                Create your account <ArrowRight size={16} />
              </button>
              <button
                className="text-button"
                onClick={() => {
                  setAuthMode("login");
                  openModal("auth");
                }}
              >
                Already have an account? Sign in
              </button>
            </div>
          ) : (
            <button
              className="button secondary-button full-width"
              onClick={async () => {
                try {
                  await api("auth/logout", { method: "POST" });
                  setWorkspace(null);
                  setModal("auth");
                  setAuthMode("login");
                  setView("My files");
                  setFolder(null);
                  setSearch("");
                  setCategory(null);
                  setSelected([]);
                  notify("You’ve been signed out.");
                } catch (e) {
                  notify((e as Error).message);
                }
              }}
            >
              {" "}
              <LogOut size={16} />
              Sign out
            </button>
          )}
        </ModalShell>
      )}{" "}
    </>
  );
}
