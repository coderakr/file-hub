import { api } from "@/lib/client/api";
import { ArrowRight, LoaderCircle } from "lucide-react";

import { ModalShell } from "@/features/workspace/components/modal-shell";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function AuthDialog() {
  const {
    modal,
    authMode,
    closeModal,
    setAuthMode,
    setError,
    formAction,
    refresh,
    setModal,
    notify,
    error,
    busy,
  } = useWorkspaceContext();
  return (
    <>
      {" "}
      {modal === "auth" && (
        <ModalShell
          title={
            authMode === "register" ? "Make yourself at home." : "Welcome back."
          }
          subtitle={
            authMode === "register"
              ? "One account. A little space for everything you do."
              : "Your ideas are right where you left them."
          }
          onClose={closeModal}
        >
          <div className="auth-tabs">
            <button
              className={authMode === "register" ? "active" : ""}
              onClick={() => {
                setAuthMode("register");
                setError("");
              }}
            >
              Create account
            </button>
            <button
              className={authMode === "login" ? "active" : ""}
              onClick={() => {
                setAuthMode("login");
                setError("");
              }}
            >
              Sign in
            </button>
          </div>
          <form
            onSubmit={(e) =>
              void formAction(e, async (data) => {
                await api(`auth/${authMode}`, {
                  method: "POST",
                  body: JSON.stringify(Object.fromEntries(data)),
                });
                await refresh();
                setModal(null);
                notify(
                  authMode === "register"
                    ? "Welcome home. Your account is ready."
                    : "Welcome back.",
                );
              })
            }
          >
            {authMode === "register" && (
              <label className="field-label">
                Your name
                <input
                  name="name"
                  placeholder="Alex Morgan"
                  required
                  maxLength={100}
                  autoComplete="name"
                />
              </label>
            )}
            <label className="field-label">
              Email address
              <input
                name="email"
                type="email"
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </label>
            <label className="field-label">
              Password
              <input
                name="password"
                type="password"
                placeholder="At least 8 characters"
                minLength={8}
                maxLength={128}
                required
                autoComplete={
                  authMode === "register" ? "new-password" : "current-password"
                }
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button
              className="button primary-button full-width"
              disabled={busy}
            >
              {busy ? (
                <LoaderCircle size={17} className="spin" />
              ) : authMode === "register" ? (
                "Create my account"
              ) : (
                "Sign in"
              )}
              {!busy && <ArrowRight size={16} />}
            </button>
            <p className="form-footnote">
              {authMode === "register"
                ? "100 MB of storage. Sign in to upload and share your files."
                : "A private, secure space for your everyday essentials."}
            </p>
          </form>
        </ModalShell>
      )}{" "}
    </>
  );
}
