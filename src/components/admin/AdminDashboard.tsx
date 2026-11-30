"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ExternalLink,
  LogOut,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import {
  deleteProjectAction,
  reorderProjectAction,
  signOutAction,
  toggleProjectStatusAction,
} from "@/app/admin/actions";
import type { Project } from "@/lib/types";
import { parsePlaceholderId } from "@/lib/placeholders";
import { PlaceholderIllustration } from "@/components/showcase/PlaceholderIllustration";
import { ProjectFormModal } from "@/components/admin/ProjectFormModal";

interface AdminDashboardProps {
  initialProjects: Project[];
  adminEmail: string;
}

export function AdminDashboard({
  initialProjects,
  adminEmail,
}: AdminDashboardProps) {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>(initialProjects);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const stats = useMemo(() => {
    const published = projects.filter((p) => p.status === "published").length;
    return {
      total: projects.length,
      published,
      drafts: projects.length - published,
    };
  }, [projects]);

  const existingCategories = useMemo(() => {
    const unique = new Set<string>();
    for (const project of projects) {
      const cat = project.category.trim();
      if (cat) unique.add(cat);
    }
    return Array.from(unique).sort((a, b) => a.localeCompare(b));
  }, [projects]);

  const trimmedQuery = searchQuery.trim().toLowerCase();
  const isSearching = trimmedQuery.length > 0;

  const visibleProjects = useMemo(() => {
    if (!trimmedQuery) return projects;
    return projects.filter((project) => {
      const haystack = [
        project.title,
        project.slug,
        project.category,
        ...project.tech_tags,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(trimmedQuery);
    });
  }, [projects, trimmedQuery]);

  function openCreateModal() {
    setEditingProject(null);
    setIsModalOpen(true);
  }

  function openEditModal(project: Project) {
    setEditingProject(project);
    setIsModalOpen(true);
  }

  function handleSaved(saved: Project, mode: "create" | "edit") {
    setProjects((prev) => {
      if (mode === "create") {
        return [...prev, saved];
      }
      return prev.map((item) => (item.id === saved.id ? saved : item));
    });
    setIsModalOpen(false);
    setEditingProject(null);
    setFeedback(
      mode === "create"
        ? `Created "${saved.title}".`
        : `Updated "${saved.title}".`
    );
    router.refresh();
  }

  function handleToggleStatus(project: Project) {
    setFeedback(null);
    setBusyId(project.id);
    startTransition(async () => {
      const result = await toggleProjectStatusAction(project.id);
      setBusyId(null);
      if (!result.success || !result.data) {
        setFeedback(result.error ?? "Failed to update status.");
        return;
      }
      setProjects((prev) =>
        prev.map((item) => (item.id === project.id ? result.data! : item))
      );
      router.refresh();
    });
  }

  function handleReorder(project: Project, direction: "up" | "down") {
    const currentIndex = projects.findIndex((p) => p.id === project.id);
    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (
      currentIndex === -1 ||
      targetIndex < 0 ||
      targetIndex >= projects.length
    ) {
      return;
    }

    const previous = projects;
    const optimistic = [...projects];
    const [moved] = optimistic.splice(currentIndex, 1);
    optimistic.splice(targetIndex, 0, moved);
    setProjects(optimistic);
    setFeedback(null);
    setBusyId(project.id);

    startTransition(async () => {
      const result = await reorderProjectAction(project.id, direction);
      setBusyId(null);
      if (!result.success) {
        setProjects(previous);
        setFeedback(result.error ?? "Failed to reorder.");
        return;
      }
      router.refresh();
    });
  }

  function handleDelete(project: Project) {
    const confirmed = window.confirm(
      `Delete "${project.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setFeedback(null);
    setBusyId(project.id);

    startTransition(async () => {
      const result = await deleteProjectAction(project.id);
      setBusyId(null);
      if (!result.success) {
        setFeedback(result.error ?? "Failed to delete project.");
        return;
      }
      setProjects((prev) => prev.filter((item) => item.id !== project.id));
      setFeedback(`Deleted "${project.title}".`);
      router.refresh();
    });
  }

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111110]">
      <header className="border-b border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#111110] font-mono text-xs font-medium text-[#FAFAF9]">
              PM
            </span>
            <div>
              <h1 className="text-sm font-semibold tracking-tight">
                Portfolio Manager
              </h1>
              <p className="font-mono text-[11px] text-stone-500">
                {adminEmail}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-[#FAFAF9] px-3.5 py-1.5 font-mono text-xs text-stone-700 transition-colors hover:border-stone-400"
            >
              <span>Public Site</span>
              <ExternalLink className="h-3 w-3" />
            </Link>

            <form action={signOutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 font-mono text-xs text-stone-700 transition-colors hover:border-red-300 hover:text-red-600"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        {/* Bento Stats */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-stone-500">
              Total Projects
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#111110]">
              {stats.total}
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-stone-500">
              Published
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold text-[#16A34A]">
              {stats.published}
            </p>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <p className="font-mono text-xs uppercase tracking-wider text-stone-500">
              Drafts
            </p>
            <p className="mt-2 font-mono text-3xl font-semibold text-stone-600">
              {stats.drafts}
            </p>
          </div>
        </section>

        {/* Toolbar */}
        <section className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title, category, or tech tag..."
              aria-label="Search projects"
              className="w-full rounded-xl border border-stone-200 bg-white py-2.5 pr-4 pl-10 text-sm text-[#111110] outline-none transition-colors focus:border-[#111110]"
            />
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#111110] px-4 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        </section>

        {feedback && (
          <div className="mt-4 rounded-xl border border-stone-200 bg-white px-4 py-2.5 font-mono text-xs text-stone-700">
            {feedback}
          </div>
        )}

        {/* Project List */}
        <section className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white">
          {visibleProjects.length === 0 ? (
            <div className="p-12 text-center">
              <p className="font-mono text-xs uppercase tracking-widest text-stone-400">
                {isSearching ? "No matching projects" : "No projects yet"}
              </p>
              <p className="mt-2 text-sm text-stone-600">
                {isSearching
                  ? "Try clearing your search filter."
                  : "Create your first portfolio project to get started."}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-stone-200">
              {visibleProjects.map((project, index) => {
                const isRowBusy = isPending && busyId === project.id;
                const isFirst = index === 0;
                const isLast = index === visibleProjects.length - 1;
                const placeholderId = parsePlaceholderId(project.thumbnail_url);

                return (
                  <li
                    key={project.id}
                    className="flex flex-col justify-between gap-4 p-5 transition-colors hover:bg-stone-50/70 md:flex-row md:items-center"
                  >
                    <div className="flex min-w-0 items-start gap-4">
                      <div className="hidden h-14 w-24 shrink-0 overflow-hidden rounded-lg border border-stone-200 bg-stone-100 sm:block">
                        {placeholderId ? (
                          <PlaceholderIllustration id={placeholderId} compact />
                        ) : project.thumbnail_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={project.thumbnail_url}
                            alt={project.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center font-mono text-[10px] text-stone-400">
                            NO IMG
                          </div>
                        )}
                      </div>

                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="truncate text-base font-semibold text-[#111110]">
                            {project.title}
                          </h2>
                          {project.featured && (
                            <span className="rounded-full border border-stone-200 bg-stone-100 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-stone-700">
                              Featured
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-xs text-stone-500">
                          <span>/{project.slug}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{project.year}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleToggleStatus(project)}
                        className={`rounded-full border px-3 py-1 font-mono text-xs transition-colors ${
                          project.status === "published"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            : "border-stone-200 bg-stone-100 text-stone-600 hover:bg-stone-200"
                        }`}
                      >
                        {project.status}
                      </button>

                      <div className="inline-flex items-center rounded-lg border border-stone-200 bg-white">
                        <button
                          type="button"
                          disabled={isSearching || isFirst || isRowBusy}
                          onClick={() => handleReorder(project, "up")}
                          title={
                            isSearching
                              ? "Clear search to reorder"
                              : "Move up"
                          }
                          aria-label={`Move ${project.title} up`}
                          className="p-1.5 text-stone-600 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isSearching || isLast || isRowBusy}
                          onClick={() => handleReorder(project, "down")}
                          title={
                            isSearching
                              ? "Clear search to reorder"
                              : "Move down"
                          }
                          aria-label={`Move ${project.title} down`}
                          className="border-l border-stone-200 p-1.5 text-stone-600 transition-colors hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {project.status === "published" && (
                        <Link
                          href={`/projects/${project.slug}`}
                          target="_blank"
                          title="Open public page"
                          aria-label={`Open ${project.title} public page`}
                          className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 transition-colors hover:border-stone-400 hover:text-[#111110]"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      )}

                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => openEditModal(project)}
                        aria-label={`Edit ${project.title}`}
                        className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 transition-colors hover:border-stone-400 hover:text-[#111110]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        disabled={isRowBusy}
                        onClick={() => handleDelete(project)}
                        aria-label={`Delete ${project.title}`}
                        className="rounded-lg border border-stone-200 bg-white p-1.5 text-stone-600 transition-colors hover:border-red-300 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>

      {isModalOpen && (
        <ProjectFormModal
          project={editingProject}
          existingCategories={existingCategories}
          onClose={() => {
            setIsModalOpen(false);
            setEditingProject(null);
          }}
          onSaved={handleSaved}
        />
      )}
    </div>
  );
}
