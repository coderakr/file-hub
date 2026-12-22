import { api } from "@/lib/client/api";
import type { Workspace } from "@/lib/types";
import { useCallback, useEffect, useRef, useState } from "react";

export function useWorkspaceData() {
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const mounted = useRef(false);
  const refresh = useCallback(async () => {
    setWorkspace(await api<Workspace>("workspace"));
  }, []);
  const initialize = useCallback(async () => {
    setLoading(true);
    setLoadError("");
    try {
      await api("auth/guest", { method: "POST" });
      await refresh();
    } catch (error) {
      setLoadError((error as Error).message);
    } finally {
      setLoading(false);
    }
  }, [refresh]);
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      void initialize();
    }
  }, [initialize]);

  return { workspace, setWorkspace, loading, loadError, refresh, initialize };
}
