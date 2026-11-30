/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import {
  Archive,
  ArchiveRestore,
  ArrowUpRight,
  BookOpen,
  Check,
  FolderKanban,
  ImagePlus,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useDispatch, useSelector } from "react-redux";
import { Dialog } from "@mui/material";
import {
  useAddProjectMutation,
  useDeleteProjectMutation,
  useGetProjectsQuery,
  useUpdateProjectMutation,
} from "../projectsApi";
import type { ProjectPayload } from "../projects.types";
import { confirmDelete } from "../../../utils/confirmDelete";
import { userInState, userDetailsInState } from "../../auth/authSlice";
import { employeeListInState } from "../../employee/employeeSlice";
import { useGetEmployeeListQuery } from "../../employee/employeeApis";
import { useUploadFileMutation } from "../../../shared/api/sharedApi";
import { taskBoardApi, useGetTaskBoardProjectsQuery } from "../../taskBoard/taskBoardApi";
import ThemedDropdown from "../../../components/ThemedDropdown";
import { PersonCell } from "../../../components/ThemedTable";
import { getImageUrl } from "../../../utils/utils";

/* ---------- small pieces ---------- */

const AVATAR_BG = ["#F17C04", "#0EA5E9", "#10B981", "#8B5CF6", "#EF4444", "#F59E0B", "#14B8A6", "#EC4899"];
const colorFor = (s: string) => AVATAR_BG[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % AVATAR_BG.length];
const initials = (s: string) =>
  s
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase() || "?";

const Avatar: React.FC<{ name: string; photo?: string | null; size?: number; ring?: boolean }> = ({
  name,
  photo,
  size = 32,
  ring = false,
}) => {
  const [failed, setFailed] = useState(false);
  const src = photo ? getImageUrl(photo) : "";
  const cls = `rounded-full shrink-0 ${ring ? "ring-2 ring-white" : ""}`;
  return src && !failed ? (
    <img
      src={src}
      alt={name}
      title={name}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className={`${cls} object-cover`}
    />
  ) : (
    <span
      title={name}
      style={{ width: size, height: size, background: colorFor(name), fontSize: size * 0.36 }}
      className={`${cls} grid place-items-center text-white font-semibold`}
    >
      {initials(name)}
    </span>
  );
};

const ProjectLogo: React.FC<{ title: string; url?: string | null; size?: number }> = ({ title, url, size = 44 }) => {
  const [failed, setFailed] = useState(false);
  const src = url ? getImageUrl(url) : "";
  return src && !failed ? (
    <img
      src={src}
      alt={title}
      onError={() => setFailed(true)}
      style={{ width: size, height: size }}
      className="rounded-xl object-contain bg-white border border-gray-100 p-1 shrink-0"
    />
  ) : (
    <span
      style={{ width: size, height: size, background: `${colorFor(title)}1A`, color: colorFor(title) }}
      className="grid place-items-center rounded-xl font-bold text-sm shrink-0"
    >
      {initials(title)}
    </span>
  );
};

const emptyForm = {
  members: [] as { id: number; name: string; photo?: string }[],
  project: "",
  projectDescription: "",
  logo: null as number | null,
  logoPreview: "",
};

/* ---------- page ---------- */

const Projects = () => {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const user = useSelector(userInState);
  const userDetails = useSelector(userDetailsInState);
  const employeeList = useSelector(employeeListInState);

  const userRole = (user?.user_type || userDetails?.role || "").toLowerCase();
  const isAdmin = ["admin", "hr", "management"].includes(userRole);

  useGetEmployeeListQuery({ user_type: user ? user.user_type : "" }, { skip: !isAdmin });
  const { data: projects, isLoading } = useGetProjectsQuery(undefined, { skip: !isAdmin });
  const { data: boardProjects = [] } = useGetTaskBoardProjectsQuery({ includeArchived: true }, { skip: !isAdmin });

  const [addProject, { isLoading: isAdding }] = useAddProjectMutation();
  const [updateProject, { isLoading: isUpdating }] = useUpdateProjectMutation();
  const [deleteProject] = useDeleteProjectMutation();
  const [uploadFile, { isLoading: isUploading }] = useUploadFileMutation();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [searchTerm, setSearchTerm] = useState("");
  const [tab, setTab] = useState<"active" | "archived">("active");
  const [archivingId, setArchivingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<number | null>(null);

  // close a card's "…" menu on outside click / Esc
  useEffect(() => {
    if (menuFor === null) return;
    const onDown = (e: MouseEvent) => {
      if (!(e.target as HTMLElement)?.closest?.("[data-proj-menu]")) setMenuFor(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuFor(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuFor]);
  const [isEditing, setIsEditing] = useState<number | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [touched, setTouched] = useState(false);
  const [error, setError] = useState("");

  const saving = isAdding || isUpdating;

  const teamOptions = useMemo(
    () =>
      (employeeList || []).filter(
        (e: any) => e.id !== user?.id && e.status === true,
      ),
    [employeeList, user?.id],
  );

  // task counts per project from the Task Board
  const counts = useMemo(() => {
    const m = new Map<number, { planned: number; progress: number; blocked: number; done: number }>();
    for (const p of boardProjects as any[])
      m.set(Number(p.id), {
        planned: Number(p.planned_tasks_count || 0),
        progress: Number(p.in_progress_tasks_count || 0),
        blocked: Number(p.blocked_tasks_count || 0),
        done: Number(p.completed_tasks_count || 0),
      });
    return m;
  }, [boardProjects]);

  const allProjects: any[] = useMemo(() => projects?.projects || [], [projects]);
  const activeCount = useMemo(() => allProjects.filter((p) => !p.archived).length, [allProjects]);
  const archivedCount = allProjects.length - activeCount;

  const list: any[] = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    return allProjects.filter(
      (p: any) =>
        (tab === "archived" ? !!p.archived : !p.archived) &&
        (!term ||
        p?.title?.toLowerCase().includes(term) ||
        (p.users_permissions_users || []).some((u: any) => u?.username?.toLowerCase().includes(term))),
    );
  }, [allProjects, searchTerm, tab]);

  const totalMembers = useMemo(() => {
    const ids = new Set<number>();
    allProjects
      .filter((p: any) => !p.archived)
      .forEach((p: any) => (p.users_permissions_users || []).forEach((u: any) => ids.add(u.id)));
    return ids.size;
  }, [allProjects]);

  if (!user) return null;

  const openBoard = (title: string) => navigate(`/tasks?project=${encodeURIComponent(title)}`);

  // the Task Board pages cache their project list; drop that cache so they
  // pick up new / archived / restored projects straight away
  const refreshBoards = () => dispatch(taskBoardApi.util.invalidateTags(["TaskBoard"]));

  /* ---------- handlers ---------- */

  const addMember = (id: number) => {
    const emp: any = teamOptions.find((e: any) => e.id === id);
    if (!emp || formData.members.some((m) => m.id === id)) return;
    setFormData((f) => ({ ...f, members: [...f.members, { id, name: emp.name, photo: emp.image }] }));
  };

  // removes by id, so a removed member is really dropped on save
  const removeMember = (id: number) => setFormData((f) => ({ ...f, members: f.members.filter((m) => m.id !== id) }));

  const handleEdit = (item: any) => {
    setIsEditing(item.id);
    setTouched(false);
    setError("");
    setFormData({
      members: (item.users_permissions_users || []).map((u: any) => ({
        id: u.id,
        name: teamOptions.find((e: any) => e.id === u.id)?.name || u.username,
        photo: u?.photo?.url,
      })),
      project: item.title || "",
      projectDescription: item.description || "",
      logo: item.logo?.id || null,
      logoPreview: item.logo?.url || "",
    });
    setFormOpen(true);
  };

  const resetForm = () => {
    setIsEditing(null);
    setTouched(false);
    setError("");
    setFormData(emptyForm);
  };

  const openCreate = () => {
    resetForm();
    setFormOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!formData.project.trim() || formData.members.length === 0) return;

    const payload: ProjectPayload = {
      title: formData.project.trim(),
      users_permissions_users: formData.members.map((m) => m.id),
      description: formData.projectDescription,
      logo: formData.logo,
    };

    try {
      setError("");
      if (isEditing) {
        await updateProject({ id: isEditing, data: payload }).unwrap();
        setFormOpen(false); // form is cleared once the popup has closed
      } else {
        await addProject(payload).unwrap();
        setFormOpen(false);
        // make sure the new project is in the board's project list, then jump to its board
        refreshBoards();
        openBoard(payload.title);
      }
    } catch (err: any) {
      console.error("Project save failed", err);
      setError(err?.data?.error?.message || "Couldn't save the project. Please try again.");
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setFormData((prev) => ({ ...prev, logoPreview: URL.createObjectURL(file) }));
    const form = new FormData();
    form.append("files", file);
    try {
      const response = await uploadFile(form).unwrap();
      if (response?.length) setFormData((prev) => ({ ...prev, logo: response[0].id }));
    } catch (err) {
      console.error("Upload failed", err);
      setFormData((prev) => ({ ...prev, logoPreview: "", logo: null }));
    }
  };

  const handleArchive = async (item: any, archive: boolean) => {
    if (archive) {
      const res = await Swal.fire({
        title: "Archive project?",
        text: `"${item.title}" will be hidden from the Task Board and from the team's project list. Its tasks and docs are kept, and you can restore it any time.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Archive",
        cancelButtonText: "Cancel",
        confirmButtonColor: "#F17C04",
        cancelButtonColor: "#E0E0E0",
        reverseButtons: true,
        focusCancel: true,
        customClass: {
          container: "swal-top-container",
          popup: "swal-rounded-popup",
          confirmButton: "swal-rounded-button",
          cancelButton: "swal-rounded-button swal-cancel-button",
        },
      });
      if (!res.isConfirmed) return;
    }
    try {
      setArchivingId(item.id);
      await updateProject({
        id: item.id,
        data: { archived: archive, archived_at: archive ? new Date().toISOString() : null },
      }).unwrap();
      if (isEditing === item.id) resetForm();
      refreshBoards();
    } catch (err) {
      console.error("Project archive failed", err);
      Swal.fire({ title: "Couldn't update the project", text: "Please try again.", icon: "error" });
    } finally {
      setArchivingId(null);
    }
  };

  const handleDeleteProject = async (id: number) => {
    if (!(await confirmDelete({ itemName: "this project" }))) return;
    try {
      await deleteProject(id).unwrap();
      if (isEditing === id) resetForm();
    } catch (err) {
      console.error("Project delete failed", err);
    }
  };

  const nameError = touched && !formData.project.trim();
  const teamError = touched && formData.members.length === 0;

  /* ---------- UI ---------- */
  const formTitle = isEditing ? "Edit project" : "New project";

  return (
    <div className="w-full flex flex-col gap-4 pb-6">
      {/* header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-black-80">Projects</h1>
          <p className="text-xs text-black-50 mt-0.5">Create projects, assign the team and keep an eye on progress</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white border border-gray-100 text-xs text-black-50">
            <FolderKanban size={14} className="text-primary" />
            <b className="text-black-80">{activeCount}</b> active
          </span>
          <span className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white border border-gray-100 text-xs text-black-50">
            <Users size={14} className="text-primary" />
            <b className="text-black-80">{totalMembers}</b> people assigned
          </span>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary text-white text-sm font-semibold shadow-sm hover:brightness-105 active:scale-[0.98] transition cursor-pointer"
          >
            <Plus size={16} /> New project
          </button>
        </div>
      </div>

      {/* ===== projects ===== */}
      <div className="w-full bg-white rounded-2xl border border-gray-100 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div className="inline-flex p-1 rounded-xl bg-[#f4f4f5]" role="tablist">
            {(
              [
                { key: "active", label: "Active", count: activeCount, icon: <FolderKanban size={14} /> },
                { key: "archived", label: "Archived", count: archivedCount, icon: <Archive size={14} /> },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-semibold transition-all cursor-pointer ${
                  tab === t.key ? "bg-white text-black-80 shadow-sm" : "text-black-50 hover:text-black-80"
                }`}
              >
                <span className={tab === t.key ? "text-primary" : ""}>{t.icon}</span>
                {t.label}
                <span
                  className={`min-w-[20px] px-1.5 rounded-full text-[11px] leading-5 ${
                    tab === t.key ? "bg-primary-20 text-primary" : "bg-gray-200 text-black-50"
                  }`}
                >
                  {t.count}
                </span>
              </button>
            ))}
          </div>
          <label className="att-search group flex items-center gap-2 w-full sm:w-72 h-10 px-3 rounded-xl border border-gray-200 bg-[#fafafa] transition-all">
            <Search size={15} className="text-gray-400 group-focus-within:text-primary shrink-0" />
            <input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Find project or member…"
              className="w-full bg-transparent outline-none text-sm text-black-80 placeholder:text-gray-400"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm("")}
                aria-label="Clear search"
                className="text-gray-400 hover:text-primary cursor-pointer"
              >
                <X size={13} />
              </button>
            )}
          </label>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="h-[178px] rounded-2xl border border-gray-100 animate-pulse bg-gray-50" />
            ))}
          </div>
        ) : list.length === 0 ? (
          <div className="flex flex-col items-center text-center py-16">
            <span className="grid place-items-center w-12 h-12 rounded-2xl bg-primary-20 text-primary mb-3">
              {tab === "archived" ? <Archive size={22} /> : <FolderKanban size={22} />}
            </span>
            <p className="text-sm font-semibold text-black-80">
              {searchTerm
                ? "No projects match your search"
                : tab === "archived"
                  ? "No archived projects"
                  : "No active projects"}
            </p>
            <p className="text-xs text-black-50 mt-1">
              {searchTerm
                ? "Try another name."
                : tab === "archived"
                  ? "Projects that aren't live can be archived from their card menu."
                  : "Create your first project to get started."}
            </p>
            {!searchTerm && tab === "active" && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-primary text-white text-sm font-semibold hover:brightness-105 transition cursor-pointer"
              >
                <Plus size={15} /> New project
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
            {list.map((item: any, i: number) => {
              const members: any[] = item.users_permissions_users || [];
              const c = counts.get(Number(item.id)) || { planned: 0, progress: 0, blocked: 0, done: 0 };
              const total = c.planned + c.progress + c.blocked + c.done;
              const pct = total ? Math.round((c.done / total) * 100) : 0;
              const archived = !!item.archived;
              const busy = archivingId === item.id;
              const menuOpen = menuFor === item.id;
              return (
                <div
                  key={item.id}
                  role="link"
                  tabIndex={0}
                  onClick={() => openBoard(item.title)}
                  onKeyDown={(e) => {
                    if (e.target !== e.currentTarget) return;
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      openBoard(item.title);
                    }
                  }}
                  style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
                  className={`proj-card group relative flex flex-col p-4 rounded-2xl border transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary-50 ${
                    archived ? "bg-[#fafafa] border-gray-100" : "bg-white border-gray-100 hover:border-primary-50"
                  } ${menuOpen ? "z-30" : ""}`}
                >
                  {/* top: logo, name, menu */}
                  <div className="flex items-start gap-3">
                    <div className={archived ? "grayscale opacity-70" : ""}>
                      <ProjectLogo title={item.title || "?"} url={item.logo?.url} size={42} />
                    </div>
                    <div className="min-w-0 flex-1 pt-0.5">
                      <p className="font-semibold text-[15px] leading-5 text-black-80 truncate" title={item.title}>
                        {item.title}
                      </p>
                      <p
                        className={`text-xs mt-0.5 truncate ${item.description ? "text-black-50" : "text-gray-400 italic"}`}
                        title={item.description || undefined}
                      >
                        {item.description || "No description"}
                      </p>
                    </div>

                    {/* actions menu */}
                    <div className="relative shrink-0 -mr-1.5 -mt-1" data-proj-menu>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuFor(menuOpen ? null : item.id);
                        }}
                        aria-label={`Actions for ${item.title}`}
                        aria-haspopup="menu"
                        aria-expanded={menuOpen}
                        className={`grid place-items-center w-8 h-8 rounded-lg transition-colors cursor-pointer ${
                          menuOpen
                            ? "bg-primary-20 text-primary"
                            : "text-gray-400 hover:text-black-80 hover:bg-gray-100"
                        }`}
                      >
                        {busy ? <Loader2 size={16} className="animate-spin" /> : <MoreHorizontal size={18} />}
                      </button>
                      {menuOpen && (
                        <div
                          role="menu"
                          onClick={(e) => e.stopPropagation()}
                          className="proj-menu absolute right-0 top-9 w-44 p-1.5 rounded-xl bg-white border border-gray-100 shadow-[0_16px_40px_-12px_rgba(0,0,0,0.25)]"
                        >
                          <MenuItem icon={<Pencil size={14} />} label="Edit details" onClick={() => { setMenuFor(null); handleEdit(item); }} />
                          <MenuItem
                            icon={archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                            label={archived ? "Restore project" : "Archive project"}
                            onClick={() => { setMenuFor(null); handleArchive(item, !archived); }}
                          />
                          <div className="my-1 h-px bg-gray-100" />
                          <MenuItem
                            danger
                            icon={<Trash2 size={14} />}
                            label="Delete"
                            onClick={() => { setMenuFor(null); handleDeleteProject(item.id); }}
                          />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* progress */}
                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] text-black-50 mb-1.5">
                      <span className="flex items-center gap-1.5">
                        {archived && (
                          <span
                            title={item.archivedAt ? `Archived on ${new Date(item.archivedAt).toLocaleDateString()}` : "Archived"}
                            className="inline-flex items-center gap-1 px-1.5 py-px rounded-md bg-gray-200 text-[10px] font-semibold text-black-50 uppercase tracking-wide"
                          >
                            <Archive size={10} /> Archived
                          </span>
                        )}
                        {total ? (
                          <span>
                            <b className="text-black-80">{c.done}</b>/{total} tasks done
                          </span>
                        ) : (
                          <span>No tasks yet</span>
                        )}
                      </span>
                      {total > 0 && <span className="font-semibold text-black-80">{pct}%</span>}
                    </div>
                    <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden flex">
                      {total > 0 && (
                        <>
                          <span className="att-bar h-full bg-emerald-500" style={{ width: `${(c.done / total) * 100}%` }} />
                          <span className="att-bar h-full bg-amber-400" style={{ width: `${(c.progress / total) * 100}%` }} />
                          <span className="att-bar h-full bg-rose-400" style={{ width: `${(c.blocked / total) * 100}%` }} />
                        </>
                      )}
                    </div>
                    <div className="flex gap-3 mt-1.5 h-4 text-[10.5px] text-black-50">
                      {total > 0 && (
                        <>
                          <span><i className="inline-block w-1.5 h-1.5 rounded-full bg-amber-400 mr-1" />{c.progress} in progress</span>
                          <span><i className="inline-block w-1.5 h-1.5 rounded-full bg-gray-300 mr-1" />{c.planned} planned</span>
                          {c.blocked > 0 && (
                            <span><i className="inline-block w-1.5 h-1.5 rounded-full bg-rose-400 mr-1" />{c.blocked} blocked</span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* bottom: team, docs, board */}
                  <div className="flex items-center justify-between gap-2 pt-3 mt-3 border-t border-gray-100">
                    {members.length ? (
                      <div
                        className="flex -space-x-2"
                        title={members.map((m: any) => m.username).join(", ")}
                      >
                        {members.slice(0, 4).map((m: any) => (
                          <Avatar key={m.id} name={m.username || "?"} photo={m?.photo?.url} size={26} ring />
                        ))}
                        {members.length > 4 && (
                          <span className="grid place-items-center w-[26px] h-[26px] rounded-full ring-2 ring-white bg-gray-100 text-[10px] font-semibold text-black-80">
                            +{members.length - 4}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-orange-50 text-[11px] font-medium text-orange-500">
                        <Users size={12} /> No team
                      </span>
                    )}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          navigate(`/knowledge-base?project=${item.id}`);
                        }}
                        title="Docs / knowledge base"
                        aria-label={`${item.title} docs`}
                        className="grid place-items-center w-8 h-8 rounded-lg text-gray-500 hover:text-primary hover:bg-primary-20 transition-colors cursor-pointer"
                      >
                        <BookOpen size={15} />
                      </button>
                      <span className="inline-flex items-center gap-1 pl-1.5 pr-1 py-1.5 rounded-lg text-xs font-semibold text-primary group-hover:bg-primary-20 transition-colors">
                        To-do lists <ArrowUpRight size={13} className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ===== create / edit popup ===== */}
      <Dialog
        open={formOpen}
        onClose={() => !saving && setFormOpen(false)}
        fullWidth
        maxWidth="sm"
        disableEnforceFocus
        TransitionProps={{ onExited: resetForm }}
        PaperProps={{ sx: { borderRadius: "20px", m: 2 } }}
      >
        <div className="proj-form p-6">
          <div className="flex items-start justify-between gap-2 mb-5">
            <div className="flex items-center gap-3">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-primary-20 text-primary">
                {isEditing ? <Pencil size={17} /> : <Plus size={19} />}
              </span>
              <div>
                <h2 className="text-lg font-semibold text-black-80 leading-6">{formTitle}</h2>
                <p className="text-xs text-black-50">
                  {isEditing ? "Update details and team" : "Name it and pick the team — you'll land on its to-do lists"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              disabled={saving}
              aria-label="Close"
              className="grid place-items-center w-8 h-8 rounded-lg text-gray-400 hover:text-black-80 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X size={18} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* logo + name */}
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Upload project logo"
                className="proj-logo group relative grid place-items-center w-[72px] h-[72px] rounded-2xl border-2 border-dashed border-gray-200 bg-[#fafafa] hover:border-primary hover:bg-primary-20/40 transition-colors overflow-hidden shrink-0 cursor-pointer"
              >
                {formData.logoPreview ? (
                  <>
                    <img
                      src={formData.logoPreview.startsWith("blob:") ? formData.logoPreview : getImageUrl(formData.logoPreview)}
                      alt=""
                      className="w-full h-full object-contain p-1.5"
                    />
                    <span className="absolute inset-0 grid place-items-center bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity">
                      <ImagePlus size={16} />
                    </span>
                  </>
                ) : (
                  <span className="flex flex-col items-center gap-0.5 text-gray-400 group-hover:text-primary transition-colors">
                    <ImagePlus size={20} />
                    <span className="text-[9.5px] font-medium">Logo</span>
                  </span>
                )}
                {isUploading && (
                  <span className="absolute inset-0 grid place-items-center bg-white/70">
                    <Loader2 size={18} className="animate-spin text-primary" />
                  </span>
                )}
              </button>
              <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />

              <label className="flex-1 flex flex-col gap-1.5 min-w-0">
                <span className="text-xs font-semibold text-black-80">
                  Project name <span className="text-rose-500">*</span>
                </span>
                <input
                  type="text"
                  autoFocus
                  value={formData.project}
                  onChange={(e) => setFormData({ ...formData, project: e.target.value })}
                  placeholder="e.g. Mozart"
                  className={`proj-input h-11 px-3.5 rounded-xl border bg-[#fafafa] text-sm outline-none transition-all ${
                    nameError ? "border-rose-400" : "border-gray-200"
                  }`}
                />
                {nameError && <span className="text-[11px] text-rose-500">Give the project a name</span>}
              </label>
            </div>

            {/* team */}
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-black-80">
                Team members <span className="text-rose-500">*</span>
              </span>
              <ThemedDropdown<number>
                value={null}
                onChange={addMember}
                variant="field"
                error={teamError}
                placeholder={formData.members.length ? "Add another member…" : "Select team members…"}
                searchPlaceholder="Search employee…"
                ariaLabel="Add team member"
                options={teamOptions
                  .filter((e: any) => !formData.members.some((m) => m.id === e.id))
                  .map((e: any) => ({
                    value: e.id,
                    searchText: `${e.name} ${e.designation || ""}`,
                    label: <PersonCell name={e.name} photo={e.image} sub={e.designation} />,
                  }))}
              />
              {teamError && <span className="text-[11px] text-rose-500">Pick at least one person</span>}
              {formData.members.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {formData.members.map((m) => (
                    <span
                      key={m.id}
                      className="proj-chip inline-flex items-center gap-1.5 pl-1 pr-1.5 py-1 rounded-full bg-primary-20/60 text-xs font-medium text-black-80"
                    >
                      <Avatar name={m.name} photo={m.photo} size={20} />
                      {m.name}
                      <button
                        type="button"
                        onClick={() => removeMember(m.id)}
                        aria-label={`Remove ${m.name}`}
                        className="grid place-items-center w-4 h-4 rounded-full text-black-50 hover:text-white hover:bg-rose-500 transition-colors cursor-pointer"
                      >
                        <X size={11} />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* description */}
            <label className="flex flex-col gap-1.5">
              <span className="text-xs font-semibold text-black-80">
                Description <span className="font-normal text-black-50">(optional)</span>
              </span>
              <textarea
                value={formData.projectDescription}
                onChange={(e) => setFormData({ ...formData, projectDescription: e.target.value })}
                placeholder="What is this project about?"
                rows={3}
                className="proj-input px-3.5 py-2.5 rounded-xl border border-gray-200 bg-[#fafafa] text-sm outline-none transition-all resize-none"
              />
            </label>

            {error && <p className="text-xs text-rose-600 bg-rose-50 rounded-lg px-3 py-2">{error}</p>}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                disabled={saving}
                className="h-11 px-5 rounded-xl text-sm font-semibold text-black-50 hover:text-black-80 hover:bg-gray-100 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || isUploading}
                className="h-11 px-6 rounded-xl bg-primary text-white text-sm font-semibold shadow-sm hover:brightness-105 active:scale-[0.98] disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {saving ? <Loader2 size={16} className="animate-spin" /> : isEditing ? <Check size={16} /> : <Plus size={16} />}
                {isEditing ? "Save changes" : "Create project"}
              </button>
            </div>
          </form>
        </div>
      </Dialog>
    </div>
  );
};

const MenuItem: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void; danger?: boolean }> = ({
  icon,
  label,
  onClick,
  danger,
}) => (
  <button
    type="button"
    role="menuitem"
    onClick={onClick}
    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
      danger ? "text-rose-600 hover:bg-rose-50" : "text-black-80 hover:bg-primary-20 hover:text-primary"
    }`}
  >
    <span className={danger ? "" : "text-gray-500"}>{icon}</span>
    {label}
  </button>
);

export default Projects;
