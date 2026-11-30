"use client";

import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";
import { Check, ImagePlus, Loader2, Plus, Star, Trash2, X } from "lucide-react";
import {
  createProjectAction,
  updateProjectAction,
  uploadThumbnailAction,
} from "@/app/admin/actions";
import type { Project, ProjectStatus } from "@/lib/types";
import { compressProjectImage } from "@/lib/image-compression";
import {
  PLACEHOLDER_PRESETS,
  isPlaceholderThumbnail,
  parsePlaceholderId,
  toPlaceholderValue,
} from "@/lib/placeholders";
import { slugify } from "@/lib/validations/project";
import { PlaceholderIllustration } from "@/components/showcase/PlaceholderIllustration";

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
  const initialImages = project?.images?.length
    ? project.images.filter((url) => !isPlaceholderThumbnail(url))
    : project?.thumbnail_url && !isPlaceholderThumbnail(project.thumbnail_url)
      ? [project.thumbnail_url]
      : [];
  const [images, setImages] = useState<string[]>(initialImages);
  const [thumbnailUrl, setThumbnailUrl] = useState(
    project?.thumbnail_url ?? initialImages[0] ?? ""
  );
  const selectedPlaceholderId = parsePlaceholderId(thumbnailUrl);
  const [imageUrlInput, setImageUrlInput] = useState("");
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

  const uploadFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return;

      const remainingSlots = 10 - images.length;
      if (remainingSlots <= 0) {
        setError("Maximum 10 images allowed per project.");
        return;
      }

      const filesToUpload = files.slice(0, remainingSlots);
      setError(null);
      setIsUploading(true);

      const uploadedUrls: string[] = [];
      for (const file of filesToUpload) {
        let fileToUpload: File;
        try {
          fileToUpload = await compressProjectImage(file);
        } catch (err) {
          setError(
            err instanceof Error ? err.message : "Failed to compress image"
          );
          break;
        }

        const formData = new FormData();
        formData.append("file", fileToUpload);
        const result = await uploadThumbnailAction(formData);
        if (!result.success || !result.data) {
          setError(result.error ?? "Upload failed");
          break;
        }
        uploadedUrls.push(result.data.url);
      }

      setIsUploading(false);

      if (uploadedUrls.length > 0) {
        setImages((prev) => {
          const merged = Array.from(new Set([...prev, ...uploadedUrls]));
          if (
            (!thumbnailUrl || isPlaceholderThumbnail(thumbnailUrl)) &&
            merged[0]
          ) {
            setThumbnailUrl(merged[0]);
          }
          return merged;
        });
      }
    },
    [images.length, thumbnailUrl]
  );

  useEffect(() => {
    function handlePaste(event: ClipboardEvent) {
      const items = Array.from(event.clipboardData?.items ?? []);
      const imageFiles = items
        .filter((item) => item.kind === "file" && item.type.startsWith("image/"))
        .map((item) => item.getAsFile())
        .filter((file): file is File => Boolean(file));

      if (imageFiles.length === 0) return;

      event.preventDefault();
      if (isUploading || isSaving) return;

      void uploadFiles(imageFiles);
    }

    window.addEventListener("paste", handlePaste);
    return () => {
      window.removeEventListener("paste", handlePaste);
    };
  }, [isSaving, isUploading, uploadFiles]);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    await uploadFiles(files);
  }

  function handleAddImageUrl() {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) return;
    if (images.length >= 10) {
      setError("Maximum 10 images allowed per project.");
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== "https:") {
        setError("Image URL must start with https://");
        return;
      }
    } catch {
      setError("Please enter a valid https:// URL");
      return;
    }

    setError(null);
    setImages((prev) => {
      if (prev.includes(trimmed)) return prev;
      const next = [...prev, trimmed];
      if (!thumbnailUrl || isPlaceholderThumbnail(thumbnailUrl)) {
        setThumbnailUrl(trimmed);
      }
      return next;
    });
    setImageUrlInput("");
  }

  function handleRemoveImage(url: string) {
    setImages((prev) => {
      const next = prev.filter((item) => item !== url);
      if (thumbnailUrl === url) {
        setThumbnailUrl(next[0] ?? "");
      }
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setIsSaving(true);

    const techTags = tagsInput
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    const effectiveThumbnail = thumbnailUrl || images[0] || null;
    const effectiveImages =
      effectiveThumbnail &&
      !isPlaceholderThumbnail(effectiveThumbnail) &&
      !images.includes(effectiveThumbnail)
        ? [effectiveThumbnail, ...images]
        : images;

    const payload = {
      title,
      slug,
      category,
      year: Number(year),
      summary,
      case_study: caseStudy,
      thumbnail_url: effectiveThumbnail,
      images: effectiveImages,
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
              Description (separate paragraphs with a blank line)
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

          {/* Multi-Image Uploader & Thumbnail Selector */}
          <div>
            <div className="flex items-center justify-between">
              <label className="block font-mono text-xs text-stone-600">
                Project Images ({images.length}/10, auto-compressed to WebP)
              </label>
              {images.length > 0 && (
                <span className="font-mono text-[11px] text-stone-400">
                  Click star to set card thumbnail
                </span>
              )}
            </div>

            <div className="mt-1.5 flex flex-col gap-3 rounded-xl border border-dashed border-stone-300 bg-[#FAFAF9] p-4">
              {images.length > 0 && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {images.map((url, idx) => {
                    const isThumb = thumbnailUrl === url;
                    return (
                      <div
                        key={url}
                        className={`group relative overflow-hidden rounded-lg border bg-white ${
                          isThumb
                            ? "border-[#111110] ring-1 ring-[#111110]"
                            : "border-stone-200"
                        }`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={url}
                          alt={`Project image ${idx + 1}`}
                          className="aspect-[16/10] w-full object-cover"
                        />
                        <div className="flex items-center justify-between gap-1 border-t border-stone-100 px-2 py-1.5">
                          <button
                            type="button"
                            onClick={() => setThumbnailUrl(url)}
                            className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[10px] transition-colors ${
                              isThumb
                                ? "bg-[#111110] text-[#FAFAF9]"
                                : "text-stone-600 hover:bg-stone-100"
                            }`}
                          >
                            {isThumb ? (
                              <Check className="h-3 w-3" />
                            ) : (
                              <Star className="h-3 w-3" />
                            )}
                            <span>{isThumb ? "Thumbnail" : "Set Thumb"}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleRemoveImage(url)}
                            aria-label={`Remove image ${idx + 1}`}
                            className="rounded p-1 text-stone-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {images.length < 10 && (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-stone-200 bg-white py-2.5 text-xs text-stone-600 transition-colors hover:border-stone-400 hover:text-[#111110]">
                  {isUploading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  <span className="font-mono">
                    {isUploading
                      ? "Compressing & uploading..."
                      : "Upload or paste (Ctrl+V) image(s) (JPG, PNG, WebP, AVIF)"}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/jpeg,image/png,image/webp,image/avif"
                    onChange={handleFileChange}
                    disabled={isUploading}
                    className="sr-only"
                  />
                </label>
              )}

              <div className="flex gap-2">
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddImageUrl();
                    }
                  }}
                  placeholder="Or paste https:// image URL"
                  className="flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs outline-none focus:border-[#111110]"
                />
                <button
                  type="button"
                  onClick={handleAddImageUrl}
                  disabled={!imageUrlInput.trim() || images.length >= 10}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 font-mono text-xs text-stone-700 transition-colors hover:border-[#111110] disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {images.length === 0 && (
                <div className="border-t border-stone-200 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-stone-600">
                      Placeholder Illustration (used as card thumbnail)
                    </span>
                    {selectedPlaceholderId && (
                      <button
                        type="button"
                        onClick={() => setThumbnailUrl("")}
                        className="font-mono text-[11px] text-stone-500 underline-offset-2 hover:text-[#111110] hover:underline"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <div className="mt-2.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <button
                      type="button"
                      onClick={() => setThumbnailUrl("")}
                      className={`group overflow-hidden rounded-lg border bg-white text-left transition-colors ${
                        !selectedPlaceholderId
                          ? "border-[#111110] ring-1 ring-[#111110]"
                          : "border-stone-200 hover:border-stone-400"
                      }`}
                    >
                      <div className="flex aspect-[16/10] w-full items-center justify-center bg-stone-100 font-mono text-[10px] uppercase tracking-wider text-stone-400">
                        Plain
                      </div>
                      <div className="flex items-center justify-between border-t border-stone-100 px-2 py-1.5">
                        <span className="truncate font-mono text-[10px] text-stone-700">
                          None
                        </span>
                        {!selectedPlaceholderId && (
                          <Check className="h-3 w-3 shrink-0 text-[#111110]" />
                        )}
                      </div>
                    </button>

                    {PLACEHOLDER_PRESETS.map((preset) => {
                      const isSelected = selectedPlaceholderId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() =>
                            setThumbnailUrl(
                              isSelected ? "" : toPlaceholderValue(preset.id)
                            )
                          }
                          className={`group overflow-hidden rounded-lg border bg-white text-left transition-colors ${
                            isSelected
                              ? "border-[#111110] ring-1 ring-[#111110]"
                              : "border-stone-200 hover:border-stone-400"
                          }`}
                        >
                          <div className="aspect-[16/10] w-full overflow-hidden bg-stone-100">
                            <PlaceholderIllustration id={preset.id} compact />
                          </div>
                          <div className="flex items-center justify-between gap-1 border-t border-stone-100 px-2 py-1.5">
                            <span className="truncate font-mono text-[10px] text-stone-700">
                              {preset.label}
                            </span>
                            {isSelected && (
                              <Check className="h-3 w-3 shrink-0 text-[#111110]" />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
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
