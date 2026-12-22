import {
  ArrowRight,
  ArrowUpRight,
  FolderPlus,
  Link2,
  Upload,
} from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function RecentActivity() {
  const { navigate, workspace, openModal, setFolder, setView } =
    useWorkspaceContext();
  return (
    <section className="activity-card">
      <div className="section-heading">
        <h2>Recent activity</h2>
        <button
          className="icon-button"
          aria-label="View all activity"
          onClick={() => navigate("Recent")}
        >
          <ArrowUpRight size={16} />
        </button>
      </div>
      <div className="activity-list">
        {(workspace?.activity || []).slice(0, 4).map((activity, i) => (
          <div className="activity-item" key={activity.id}>
            <span
              className={`activity-icon ${i === 0 ? "green" : i === 1 ? "purple" : "orange"}`}
            >
              {activity.action === "created" ? (
                <FolderPlus size={15} />
              ) : activity.action === "shared" ? (
                <Link2 size={15} />
              ) : (
                <Upload size={15} />
              )}
            </span>
            <div>
              <p>
                <strong>You</strong> {activity.action} a{" "}
                {activity.action === "created" ? "folder" : "file"}
              </p>
              <button
                onClick={() => {
                  const file = workspace?.files.find(
                    (f) => f.name === activity.name,
                  );
                  if (file) openModal("details", file);
                  else {
                    const f = workspace?.folders.find(
                      (f) => f.name === activity.name,
                    );
                    if (f) {
                      setFolder(f.id);
                      setView("My files");
                    }
                  }
                }}
              >
                {activity.name}
              </button>
              <small>
                {new Date(activity.created).toLocaleDateString("en-US", {
                  month: "short",
                  day: "numeric",
                })}{" "}
                at{" "}
                {new Date(activity.created).toLocaleTimeString("en-US", {
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </small>
            </div>
          </div>
        ))}
        {!workspace?.activity.length && (
          <p className="subtle">Your workspace story starts here.</p>
        )}
      </div>
      <button className="activity-more" onClick={() => navigate("Recent")}>
        See your recent files <ArrowRight size={14} />
      </button>
    </section>
  );
}
