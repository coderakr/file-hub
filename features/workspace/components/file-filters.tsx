import { categories } from "@/features/workspace/constants";
import { type Category } from "@/lib/types";

import { useWorkspaceContext } from "@/features/workspace/workspace-context";

export function FileFilters() {
  const { category, setCategory, sort, setSort } = useWorkspaceContext();
  return (
    <div className="filters-panel">
      <label>
        File type
        <select
          value={category || ""}
          onChange={(e) => setCategory((e.target.value as Category) || null)}
        >
          <option value="">All types</option>
          {categories.map((c) => (
            <option key={c.name}>{c.name}</option>
          ))}
        </select>
      </label>
      <label>
        Sort by
        <select
          value={sort}
          onChange={(e) => setSort(e.target.value as typeof sort)}
        >
          <option value="newest">Newest first</option>
          <option value="name">Name A–Z</option>
          <option value="size">Largest first</option>
        </select>
      </label>
      <button
        className="text-button"
        onClick={() => {
          setCategory(null);
          setSort("newest");
        }}
      >
        Reset
      </button>
    </div>
  );
}
