import { initials } from "@/features/workspace/format";
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ChevronRight,
  Menu,
  Search,
  X,
} from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function Topbar() {
  const {
    setMobileNav,
    view,
    searchInput,
    search,
    setSearch,
    notifications,
    setNotifications,
    openModal,
    workspace,
  } = useWorkspaceContext();
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <button
          className="icon-button mobile-menu"
          aria-label="Open navigation"
          onClick={() => setMobileNav(true)}
        >
          <Menu size={21} />
        </button>
        <span>Workspace</span>
        <ChevronRight size={14} />
        <strong>{view}</strong>
      </div>
      <div className="topbar-actions">
        <label className="search-box">
          <Search size={17} />
          <input
            ref={searchInput}
            aria-label="Search files"
            placeholder="Search your files..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {search ? (
            <button aria-label="Clear search" onClick={() => setSearch("")}>
              <X size={14} />
            </button>
          ) : (
            <kbd>⌘ K</kbd>
          )}
        </label>
        <div className="notification-wrap">
          <button
            className={`notification-button ${notifications ? "pressed" : ""}`}
            aria-label="Notifications"
            onClick={() => setNotifications(!notifications)}
          >
            <Bell size={20} strokeWidth={1.6} />
            <i />
          </button>
          {notifications && (
            <div className="notifications-popover">
              <h3>
                You’re all caught up <CheckCircle2 size={17} />
              </h3>
              <p>
                Your files are safely stored and ready whenever inspiration
                strikes.
              </p>
              <button
                onClick={() => {
                  setNotifications(false);
                  openModal("account");
                }}
              >
                View your account <ArrowRight size={14} />
              </button>
            </div>
          )}
        </div>
        <span className="topbar-divider" />
        <button
          className="avatar small-avatar"
          onClick={() => openModal("account")}
          aria-label="Open account"
        >
          {initials(workspace?.user.name || "Alex Morgan")}
        </button>
      </div>
    </header>
  );
}
