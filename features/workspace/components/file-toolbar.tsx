import { LayoutGrid, List, SlidersHorizontal, X } from "lucide-react";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function FileToolbar() {
  const {
    search,
    category,
    view,
    folder,
    heading,
    files,
    setCategory,
    showFilters,
    setShowFilters,
    layout,
    setLayout,
  } = useWorkspaceContext();
  return (
    <div className="section-heading file-section-heading">
      <div className="file-title-wrap">
        <h2>
          {search
            ? "Search results"
            : category ||
              (view === "My files" && !folder ? "All files" : heading)}{" "}
          <span className="section-counter">{files.length}</span>
        </h2>
        {category && (
          <button className="filter-chip" onClick={() => setCategory(null)}>
            Clear filter <X size={12} />
          </button>
        )}
      </div>
      <div className="table-controls">
        <button
          className={`filter-button ${showFilters ? "active" : ""}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal size={15} />
          <span>Filter</span>
        </button>
        <div className="view-toggle">
          <button
            className={layout === "list" ? "selected" : ""}
            onClick={() => setLayout("list")}
            aria-label="List view"
          >
            <List size={17} />
          </button>
          <button
            className={layout === "grid" ? "selected" : ""}
            onClick={() => setLayout("grid")}
            aria-label="Grid view"
          >
            <LayoutGrid size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
