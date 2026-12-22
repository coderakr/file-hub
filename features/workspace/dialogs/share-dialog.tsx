import { initials } from "@/features/workspace/format";
import { api } from "@/lib/client/api";
import { formatBytes } from "@/lib/types";
import {
  Copy,
  Link2,
  LoaderCircle,
  Mail,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

import { FileIcon } from "@/features/workspace/components/file-icon";
import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function ShareDialog() {
  const {
    modal,
    activeFile,
    closeModal,
    shareHours,
    setShareHours,
    busy,
    setBusy,
    setError,
    setShareUrl,
    refresh,
    shareUrl,
    notify,
    workspace,
    grants,
    setGrants,
    formAction,
    error,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "share" && activeFile && (
        <ModalShell
          title="Good things are better shared"
          subtitle={activeFile.name}
          onClose={closeModal}
        >
          <div className="share-file">
            <FileIcon file={activeFile} />
            <div>
              <strong>{activeFile.name}</strong>
              <small>{formatBytes(activeFile.size)} · You own this file</small>
            </div>
            <ShieldCheck size={18} />
          </div>
          <h3 className="modal-section-title">
            <Link2 size={17} />
            Share a link
          </h3>
          <p className="subtle">
            Anyone with this link can download the file until it expires.
          </p>
          <div className="share-controls">
            <select
              aria-label="Link expiration"
              value={shareHours}
              onChange={(e) => setShareHours(e.target.value)}
            >
              <option value="1">Expires in 1 hour</option>
              <option value="24">Expires in 24 hours</option>
              <option value="168">Expires in 7 days</option>
            </select>
            <button
              disabled={busy}
              className="button primary-button"
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  const data = await api<{ url: string }>(
                    `files/${activeFile.id}/share`,
                    {
                      method: "POST",
                      body: JSON.stringify({ hours: Number(shareHours) }),
                    },
                  );
                  setShareUrl(data.url);
                  await refresh();
                } catch (e) {
                  setError((e as Error).message);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy ? (
                <LoaderCircle className="spin" size={15} />
              ) : (
                <Link2 size={15} />
              )}
              Create link
            </button>
          </div>
          {shareUrl && (
            <div className="copy-link">
              <input readOnly aria-label="Sharing link" value={shareUrl} />
              <button
                aria-label="Copy link"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(shareUrl);
                    notify("Link copied. A little inspiration, on its way.");
                  } catch {
                    setError("Copy the link from the field above.");
                  }
                }}
              >
                <Copy size={17} />
              </button>
            </div>
          )}
          <button
            className="text-button revoke-link"
            onClick={async () => {
              try {
                await api(`files/${activeFile.id}/share`, { method: "DELETE" });
                setShareUrl("");
                await refresh();
                notify("All sharing links revoked.");
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            Revoke existing links
          </button>
          <div className="modal-divider" />
          <h3 className="modal-section-title">
            <Users size={17} />
            People with access
          </h3>
          <div className="access-person">
            <span className="mini-avatar green">
              {initials(workspace?.user.name || "AM")}
            </span>
            <span>You</span>
            <small>Owner</small>
          </div>
          {grants.map((g) => (
            <div className="access-person" key={g.email}>
              <Mail size={16} />
              <span>{g.email}</span>
              <small>{g.permission}</small>
              <button
                className="icon-button"
                aria-label={`Remove access for ${g.email}`}
                onClick={async () => {
                  try {
                    await api(`files/${activeFile.id}/permissions`, {
                      method: "DELETE",
                      body: JSON.stringify({ email: g.email }),
                    });
                    setGrants(grants.filter((x) => x.email !== g.email));
                    await refresh();
                  } catch (e) {
                    setError((e as Error).message);
                  }
                }}
              >
                <X size={14} />
              </button>
            </div>
          ))}
          <form
            className="invite-form"
            onSubmit={(e) =>
              void formAction(e, async (data) => {
                const values = Object.fromEntries(data);
                await api(`files/${activeFile.id}/permissions`, {
                  method: "POST",
                  body: JSON.stringify(values),
                });
                setGrants(
                  (
                    await api<{ grants: typeof grants }>(
                      `files/${activeFile.id}/permissions`,
                    )
                  ).grants,
                );
                await refresh();
                notify("Access updated.");
              })
            }
          >
            <input
              name="email"
              type="email"
              placeholder="Collaborator’s account email"
              required
              aria-label="Collaborator email"
            />
            <select name="permission" aria-label="Permission">
              <option value="viewer">Can view</option>
              <option value="editor">Can edit</option>
            </select>
            <button className="button secondary-button" disabled={busy}>
              Add
            </button>
          </form>
          <p className="form-footnote">
            Viewers can download. Editors can also rename. No email is sent.
          </p>
          {error && <p className="form-error">{error}</p>}
        </ModalShell>
      )}{" "}
    </>
  );
}
