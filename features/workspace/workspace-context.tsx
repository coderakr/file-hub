"use client";
import { createContext, useContext, type ReactNode } from "react";
import { useWorkspaceController } from "./hooks/use-workspace-controller";
const WorkspaceContext = createContext<ReturnType<
  typeof useWorkspaceController
> | null>(null);
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const workspace = useWorkspaceController();
  return (
    <WorkspaceContext.Provider value={workspace}>
      {children}
    </WorkspaceContext.Provider>
  );
}
export function useWorkspaceContext() {
  const value = useContext(WorkspaceContext);
  if (!value)
    throw new Error("Workspace components must be inside WorkspaceProvider.");
  return value;
}
