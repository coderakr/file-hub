import { ArrowUpRight, Leaf, ShieldCheck, Sparkles } from "lucide-react";

import { RecentActivity } from "@/features/workspace/components/recent-activity";
import { StorageSummary } from "@/features/workspace/components/storage-summary";
import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function WorkspaceInsights() {
  const { workspace, openModal } = useWorkspaceContext();
  return (
    <aside className="insights-column">
      <StorageSummary />
      <RecentActivity />
      <section className="grow-card">
        <div className="grow-leaf">
          <Leaf size={29} strokeWidth={1.4} />
          <Sparkles size={12} />
        </div>
        <span className="tiny-label">GOOD THINGS GROW HERE</span>
        <h3>
          A little more room.
          <br />A lot more possibility.
        </h3>
        <p>
          {workspace?.user.guest
            ? "Make this space yours. Create a free account and keep your ideas close."
            : "Your next great idea deserves a home. Make space for what inspires you."}
        </p>
        <button
          onClick={() => openModal(workspace?.user.guest ? "auth" : "upload")}
        >
          {workspace?.user.guest ? "Make it yours" : "Add something new"}{" "}
          <ArrowUpRight size={15} />
        </button>
        <div className="grow-decoration" />
      </section>
      <div className="secure-note">
        <ShieldCheck size={15} />
        <span>Your files. Your space. Always.</span>
      </div>
    </aside>
  );
}
