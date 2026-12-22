import { categories } from "@/features/workspace/constants";
import { formatBytes } from "@/lib/types";
import { ArrowUpRight, HardDrive, MoreHorizontal } from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function StorageSummary() {
  const { openModal, storedFiles, used, quota, percentage } =
    useWorkspaceContext();
  return (
    <section className="storage-card">
      <div className="section-heading">
        <h2>Storage overview</h2>
        <button
          className="icon-button"
          aria-label="Storage details"
          onClick={() => openModal("storage")}
        >
          <MoreHorizontal size={19} />
        </button>
      </div>
      <div className="storage-donut">
        <svg viewBox="0 0 200 200" aria-label="Storage by file type">
          <circle
            cx="100"
            cy="100"
            r="78"
            fill="none"
            stroke="#f0f2ed"
            strokeWidth="18"
          />
          {(() => {
            const total = storedFiles.reduce((sum, f) => sum + f.size, 0) || 1;
            return categories.map(({ name }, i) => {
              const sum = storedFiles
                .filter((f) => f.category === name)
                .reduce((s, f) => s + f.size, 0);
              const fraction = sum / total;
              const dash = fraction * 490;
              const previous = categories
                .slice(0, i)
                .reduce(
                  (offset, category) =>
                    offset +
                    (storedFiles
                      .filter((file) => file.category === category.name)
                      .reduce((bytes, file) => bytes + file.size, 0) /
                      total) *
                      490,
                  0,
                );
              return (
                <circle
                  key={name}
                  cx="100"
                  cy="100"
                  r="78"
                  fill="none"
                  stroke={["#32664d", "#a3ba8b", "#d9bc8c", "#dee4d9"][i]}
                  strokeWidth="18"
                  strokeDasharray={`${Math.max(0, dash - 5)} ${490 - Math.max(0, dash - 5)}`}
                  strokeDashoffset={-previous}
                  transform="rotate(-90 100 100)"
                  strokeLinecap="round"
                />
              );
            });
          })()}
        </svg>
        <div className="donut-label">
          <HardDrive size={20} />
          <strong>{formatBytes(used)}</strong>
          <span>of {formatBytes(quota)} used</span>
        </div>
      </div>
      <div className="storage-legend">
        {categories.map(({ name }, i) => (
          <div key={name}>
            <span className={`legend-dot legend-${i}`} />
            <span>{name}</span>
            <strong>
              {formatBytes(
                storedFiles
                  .filter((f) => f.category === name)
                  .reduce((s, f) => s + f.size, 0),
              )}
            </strong>
          </div>
        ))}
      </div>
      <div className="storage-note">
        <span className="status-dot" />{" "}
        {percentage > 80
          ? "A little spring cleaning could help."
          : "Plenty of room to make things happen."}
      </div>
      <button
        className="button storage-manage"
        onClick={() => openModal("storage")}
      >
        Manage storage <ArrowUpRight size={15} />
      </button>
    </section>
  );
}
