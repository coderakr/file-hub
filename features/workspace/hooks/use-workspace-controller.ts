import type { Modal, View } from "@/features/workspace/types";
import { api } from "@/lib/client/api";
import { ACCOUNT_STORAGE_QUOTA } from "@/lib/storage-policy";
import { type Category, type FileItem } from "@/lib/types";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { useFileUploads } from "./use-file-uploads";
import { useWorkspaceData } from "./use-workspace-data";

export function useWorkspaceController() {
  const { workspace, setWorkspace, loading, loadError, refresh, initialize } =
    useWorkspaceData();
  const [view, setView] = useState<View>("My files");
  const [category, setCategory] = useState<Category | null>(null);
  const [folder, setFolder] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [layout, setLayout] = useState<"list" | "grid">("list");
  const [sort, setSort] = useState<"newest" | "name" | "size">("newest");
  const [modal, setModal] = useState<Modal>(null);
  const [activeFile, setActiveFile] = useState<FileItem | null>(null);
  const [menu, setMenu] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [toast, setToast] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [folderColor, setFolderColor] = useState("green");
  const [shareUrl, setShareUrl] = useState("");
  const [shareHours, setShareHours] = useState("168");
  const [grants, setGrants] = useState<{ email: string; permission: string }[]>(
    [],
  );
  const [dragging, setDragging] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const searchInput = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const notify = useCallback((text: string) => {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(""), 4500);
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        searchInput.current?.focus();
      }
      if (e.key === "Escape") {
        setMenu(null);
        setNotifications(false);
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!menu) return;
    const close = () => setMenu(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menu]);
  const openModal = (name: Modal, file?: FileItem) => {
    if (name === "upload" && (!workspace || workspace.user.guest)) {
      setAuthMode("login");
      name = "auth";
    }
    setModal(name);
    setError("");
    setMenu(null);
    setShareUrl("");
    setGrants([]);
    if (file) {
      setActiveFile(file);
      if (name === "share")
        void api<{ grants: typeof grants }>(`files/${file.id}/permissions`)
          .then((d) => setGrants(d.grants))
          .catch((e) => setError(e.message));
    }
  };
  const closeModal = () => {
    if (!busy) {
      setModal(null);
      setError("");
      if (modal === "auth" && !workspace) void initialize();
    }
  };
  const navigate = (next: View) => {
    setView(next);
    setFolder(null);
    setCategory(null);
    setSelected([]);
    setSearch("");
    setMobileNav(false);
  };
  const mutate = async (
    path: string,
    data: unknown,
    message: string,
    method = "PATCH",
  ) => {
    try {
      await api(path, { method, body: JSON.stringify(data) });
      await refresh();
      notify(message);
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const ownedFiles =
    workspace?.files.filter(
      (f) => f.owner === workspace.user.id && !f.deleted,
    ) || [];
  const storedFiles =
    workspace?.files.filter((f) => f.owner === workspace.user.id) || [];
  const files = (workspace?.files || [])
    .filter((f) => {
      if (view === "Trash") return f.deleted && f.owner === workspace?.user.id;
      if (f.deleted) return false;
      if (view === "Shared with me") return f.owner !== workspace?.user.id;
      if (f.owner !== workspace?.user.id) return false;
      if (view === "Starred" && !f.starred) return false;
      return true;
    })
    .filter(
      (f) =>
        (!folder || f.folder === folder) &&
        (!category || f.category === category) &&
        f.name.toLowerCase().includes(search.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "size"
          ? b.size - a.size
          : b.created.localeCompare(a.created),
    );
  const activeFolder = workspace?.folders.find((f) => f.id === folder);
  const heading = activeFolder?.name || view;
  const used = workspace?.used || 0;
  const quota = workspace?.user.quota || ACCOUNT_STORAGE_QUOTA;
  const percentage = Math.min(100, (used / quota) * 100);
  const download = async (file: FileItem) => {
    try {
      const data = await api<{ url: string }>(`files/${file.id}/download`);
      const link = document.createElement("a");
      link.href = data.url;
      link.rel = "noopener";
      link.click();
      notify("Your download is ready.");
    } catch (e) {
      notify((e as Error).message);
    }
  };
  const { jobs, setJobs, fileInput, uploadFiles } = useFileUploads({
    canUpload: !!workspace && !workspace.user.guest,
    onSignInRequired: () => {
      openModal("upload");
      notify("Sign in or create an account to upload files.");
    },
    folder,
    onStart: () => setModal(null),
    refresh,
    notify,
  });
  const formAction = async (
    e: FormEvent<HTMLFormElement>,
    fn: (data: FormData) => Promise<void>,
  ) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await fn(new FormData(e.currentTarget));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };
  const bulkTrash = async () => {
    setBusy(true);
    try {
      for (const id of selected)
        await api(`files/${id}`, {
          method: "PATCH",
          body: JSON.stringify({ deleted: view !== "Trash" }),
        });
      setSelected([]);
      await refresh();
      notify(view === "Trash" ? "Files restored." : "Files moved to trash.");
    } catch (e) {
      notify((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return {
    setDragging,
    uploadFiles,
    mobileNav,
    setMobileNav,
    loadError,
    initialize,
    loading,
    fileInput,
    dragging,
    toast,
    setToast,
    mutate,
    setMenu,
    openModal,
    download,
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
    sort,
    setSort,
    selected,
    setSelected,
    menu,
    setSearch,
    navigate,
    storedFiles,
    used,
    quota,
    percentage,
    workspace,
    setFolder,
    setView,
    ownedFiles,
    searchInput,
    notifications,
    setNotifications,
    activeFolder,
    busy,
    bulkTrash,
    jobs,
    setJobs,
    modal,
    closeModal,
    formAction,
    folderColor,
    refresh,
    setModal,
    notify,
    setFolderColor,
    error,
    authMode,
    setAuthMode,
    setError,
    setWorkspace,
    activeFile,
    shareHours,
    setShareHours,
    setBusy,
    setShareUrl,
    shareUrl,
    grants,
    setGrants,
  };
}
