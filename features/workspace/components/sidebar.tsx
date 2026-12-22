import { navItems } from "@/features/workspace/constants";
import { initials } from "@/features/workspace/format";
import { formatBytes } from "@/lib/types";
import {
  ArrowUpRight,
  ChevronDown,
  CircleHelp,
  Cloud,
  LayoutGrid,
  Settings2,
} from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function Sidebar() {
  const {
    mobileNav,
    navigate,
    openModal,
    view,
    ownedFiles,
    workspace,
    percentage,
    used,
    quota,
  } = useWorkspaceContext();
  return (
    <aside className={`sidebar ${mobileNav ? "mobile-open" : ""}`}>
      <button
        className="brand"
        onClick={() => navigate("My files")}
        aria-label="Filehub home"
      >
        <span className="brand-mark">
          <Cloud size={29} strokeWidth={2} />
          <span />
        </span>
        filehub<span className="brand-dot">.</span>
      </button>
      <button className="workspace-switch" onClick={() => openModal("account")}>
        <span className="workspace-symbol">
          <LayoutGrid size={17} />
        </span>
        <span>
          Personal workspace<small>Let good things grow</small>
        </span>
        <ChevronDown size={15} />
      </button>
      <div className="nav-label">WORKSPACE</div>
      <nav>
        {navItems.map(({ name, icon: Icon }) => (
          <button
            key={name}
            className={`nav-item ${view === name ? "active" : ""}`}
            onClick={() => navigate(name)}
          >
            <Icon size={19} strokeWidth={1.7} />
            <span>{name}</span>
            {name === "My files" ? (
              <span className="nav-count">{ownedFiles.length || "0"}</span>
            ) : name === "Shared with me" &&
              workspace?.files.some((f) => f.owner !== workspace.user.id) ? (
              <span className="nav-count">
                {
                  workspace.files.filter((f) => f.owner !== workspace.user.id)
                    .length
                }
              </span>
            ) : null}
          </button>
        ))}
      </nav>
      <div className="sidebar-bottom">
        <div className="sidebar-storage">
          <div className="storage-label">
            <Cloud size={18} />
            <span>Your storage</span>
            <span className="plan-badge">
              {workspace?.user.guest ? "STARTER" : "PERSONAL"}
            </span>
          </div>
          <div className="storage-meter">
            <span style={{ width: `${Math.max(percentage, 3)}%` }} />
          </div>
          <p>
            <strong>{formatBytes(used)}</strong> of {formatBytes(quota)} used
          </p>
          <button onClick={() => openModal("storage")}>
            Manage storage <ArrowUpRight size={15} />
          </button>
        </div>
        <button
          className="nav-item secondary"
          onClick={() => openModal("account")}
        >
          <Settings2 size={18} />
          <span>Settings</span>
        </button>
        <button
          className="nav-item secondary"
          onClick={() => openModal("help")}
        >
          <CircleHelp size={18} />
          <span>Help & getting started</span>
          <ArrowUpRight size={14} />
        </button>
        <button className="profile" onClick={() => openModal("account")}>
          <span className="avatar main-avatar">
            {initials(workspace?.user.name || "Alex Morgan")}
          </span>
          <span>
            <strong>{workspace?.user.name || "Alex Morgan"}</strong>
            <small>
              {workspace?.user.guest
                ? "Demo workspace"
                : workspace?.user.email || "Connecting…"}
            </small>
          </span>
          <ChevronDown size={15} />
        </button>
      </div>
    </aside>
  );
}
