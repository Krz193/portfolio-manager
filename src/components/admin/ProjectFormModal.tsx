"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { ImagePlus, Loader2, Trash2, X } from "lucide-react";
import {
  createProjectAction,
  updateProjectAction,
  uploadThumbnailAction,
} from "@/app/admin/actions";
import type { Project, ProjectStatus } from "@/lib/types";
import { slugify } from "@/lib/validations/project";

interface ProjectFormModalProps {
  project: Project | null;
  existingCategories: string[];
  onClose: () => void;
  onSaved: (saved: Project, mode: "create" | "edit") => void;
}

export function ProjectFormModal({
  project,
  existingCategories,
  onClose,
  onSaved,
}: ProjectFormModalProps) {
  const isEditing = Boolean(project);
  const currentYear = new Date().getFullYear();

  const [title, setTitle] = useState(project?.title ?? "");
  const [slug, setSlug] = useState(project?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [category, setCategory] = useState(project?.category ?? "");
  const [year, setYear] = useState(String(project?.year ?? currentYear));
  const [summary, setSummary] = useState(project?.summary ?? "");
  const [caseStudy, setCaseStudy] = useState(project?.case_study ?? "");
  const [thumbnailUrl, setThumbnailUrl] = useState(
    project?.thumbnail_url ?? ""
  );
  const [tagsInput, setTagsInput] = useState(
    project?.tech_tags.join(", ") ?? ""
  );
  const [liveUrl, setLiveUrl] = useState(project?.live_url ?? "");
  const [repoUrl, setRepoUrl] = useState(project?.repo_url ?? "");
  const [status, setStatus] = useState<ProjectStatus>(
    project?.status ?? "draft"
  );
  const [featured, setFeatured] = useState(project?.featured ?? false);

  const [isUploading, setIsUploading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched) {
      setSlug(slugify(value));
    }
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setIsUploading(true);

    const formData = new FormData();
    formData.append("file", file);

    const result = await uploadThumbnailAction(formData);
    setIsUploading(false);

    if (!result.success || !result.data) {
      setError(result.error ?? "Upload failed");
      return;
    }

    setThumbnailUrl(result.data.url);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);

    const techTags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const payload = {
      title,
      slug,
      category,
      year: Number(year),
      summary,
      case_study: caseStudy,
      thumbnail_url: thumbnailUrl || null,
      tech_tags: techTags,
      live_url: liveUrl || null,
      repo_url: repoUrl || null,
      status,
      featured,
    };

    const result = project
      ? await updateProjectAction(project.id, payload)
      : await createProjectAction(payload);

    setIsSaving(false);

    if (!result.success || !result.data) {
      setError(result.error ?? "Failed to save project");
      return;
    }

    onSaved(result.data, project ? "edit" : "create");
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-stone-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-stone-200 bg-white px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-widest text-stone-500">
              {isEditing ? "Edit Project" : "New Project"}
            </p>
            <h2
              id="project-modal-title"
              className="text-lg font-semibold text-[#111110]"
            >
              {isEditing ? project?.title : "Create Portfolio Entry"}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-stone-500 transition-colors hover:bg-stone-100 hover:text-[#111110]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-6">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-title"
                className="block font-mono text-xs text-stone-600"
              >
                Title *
              </label>
              <input
                id="proj-title"
                type="text"
                required
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="Linear-style Issue Tracker"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="proj-slug"
                className="block font-mono text-xs text-stone-600"
              >
                Slug *
              </label>
              <input
                id="proj-slug"
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setSlug(e.target.value);
                }}
                placeholder="linear-style-issue-tracker"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 font-mono text-xs outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="proj-category"
                className="block font-mono text-xs text-stone-600"
              >
                Category *
              </label>
              <input
                id="proj-category"
                type="text"
                required
                maxLength={50}
                list="proj-category-suggestions"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Web App, SaaS, CLI..."
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
              />
              <datalist id="proj-category-suggestions">
                {existingCategories.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label
                htmlFor="proj-year"
                className="block font-mono text-xs text-stone-600"
              >
                Year *
              </label>
              <input
                id="proj-year"
                type="number"
                min={2000}
                max={2100}
                required
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 font-mono text-sm outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="proj-status"
                className="block font-mono text-xs text-stone-600"
              >
                Status
              </label>
              <select
                id="proj-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as ProjectStatus)}
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="proj-summary"
              className="block font-mono text-xs text-stone-600"
            >
              Summary * (10–400 chars)
            </label>
            <textarea
              id="proj-summary"
              rows={2}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Concise editorial description shown on the showcase card."
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm outline-none focus:border-[#111110] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="proj-case-study"
              className="block font-mono text-xs text-stone-600"
            >
              Case Study (separate paragraphs with a blank line)
            </label>
            <textarea
              id="proj-case-study"
              rows={5}
              value={caseStudy}
              onChange={(e) => setCaseStudy(e.target.value)}
              placeholder="Context, architectural decisions, performance constraints, and measurable outcomes..."
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 text-sm leading-relaxed outline-none focus:border-[#111110] focus:bg-white"
            />
          </div>

          {/* Thumbnail Uploader */}
          <div>
            <label className="block font-mono text-xs text-stone-600">
              Thumbnail Image (Supabase Storage, max 2 MB)
            </label>
            <div className="mt-1.5 flex flex-col gap-3 rounded-xl border border-dashed border-stone-300 bg-[#FAFAF9] p-4">
              {thumbnailUrl ? (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={thumbnailUrl}
                      alt="Thumbnail preview"
                      className="h-16 w-28 rounded-lg border border-stone-200 object-cover"
                    />
                    <span className="max-w-xs truncate font-mono text-[11px] text-stone-500">
                      {thumbnailUrl}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setThumbnailUrl("")}
                    className="inline-flex items-center gap-1.5 self-start rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 font-mono text-xs text-stone-600 hover:border-red-300 hover:text-red-600 sm:self-center"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 py-3 text-xs text-stone-600 hover:text-[#111110]">
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  <span className="font-mono">
                    {isUploading
                      ? "Uploading to Supabase Storage..."
                      : "Click to upload JPG, PNG, WebP, or AVIF"}
                  </span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="sr-only"
                  />
                </label>
              )}

              <input
                type="url"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="Or paste https:// thumbnail URL"
                className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#111110]"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="proj-tags"
              className="block font-mono text-xs text-stone-600"
            >
              Tech Tags (comma-separated, max 12)
            </label>
            <input
              id="proj-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="Next.js, TypeScript, Supabase, Tailwind"
              className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 font-mono text-xs outline-none focus:border-[#111110] focus:bg-white"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="proj-live"
                className="block font-mono text-xs text-stone-600"
              >
                Live Demo URL
              </label>
              <input
                id="proj-live"
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://project.example.com"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 font-mono text-xs outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="proj-repo"
                className="block font-mono text-xs text-stone-600"
              >
                Repository URL
              </label>
              <input
                id="proj-repo"
                type="url"
                value={repoUrl}
                onChange={(e) => setRepoUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="mt-1.5 w-full rounded-xl border border-stone-300 bg-[#FAFAF9] px-3.5 py-2 font-mono text-xs outline-none focus:border-[#111110] focus:bg-white"
              />
            </div>
          </div>

          <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-[#FAFAF9] px-4 py-3">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 accent-[#111110]"
            />
            <span className="text-sm text-[#111110]">
              Highlight as <span className="font-mono text-xs">Featured</span>{" "}
              (spans 2 columns in Bento showcase when first)
            </span>
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-stone-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:border-stone-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSaving || isUploading}
              className="inline-flex items-center gap-2 rounded-xl bg-[#111110] px-5 py-2 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>
                {isSaving
                  ? "Saving..."
                  : isEditing
                    ? "Save Changes"
                    : "Create Project"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
