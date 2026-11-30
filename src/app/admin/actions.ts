"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { ActionResult, Project } from "@/lib/types";
import {
  ALLOWED_IMAGE_TYPES,
  MAX_IMAGE_BYTES,
  projectInputSchema,
  type ProjectInput,
} from "@/lib/validations/project";

const uuidSchema = z.string().uuid("Invalid project ID");

const MIME_TO_EXT: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/avif": "avif",
};

function extractStorageObjectPath(publicUrl: string | null): string | null {
  if (!publicUrl) return null;
  const marker = "/storage/v1/object/public/project-thumbnails/";
  const index = publicUrl.indexOf(marker);
  if (index === -1) return null;
  return decodeURIComponent(publicUrl.slice(index + marker.length));
}

function extractProjectStoragePaths(
  thumbnailUrl: string | null,
  images: unknown
): string[] {
  const rawUrls = [
    thumbnailUrl,
    ...(Array.isArray(images) ? images : []),
  ];
  return Array.from(
    new Set(
      rawUrls
        .map((url) =>
          typeof url === "string" ? extractStorageObjectPath(url) : null
        )
        .filter((p): p is string => Boolean(p))
    )
  );
}

function revalidatePortfolioPaths(slugs: string[]) {
  revalidatePath("/");
  revalidatePath("/admin");
  for (const slug of new Set(slugs.filter(Boolean))) {
    revalidatePath(`/projects/${slug}`);
  }
}

export async function createProjectAction(
  input: ProjectInput
): Promise<ActionResult<Project>> {
  try {
    const { supabase } = await requireAdmin();
    const parsed = projectInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid project payload",
      };
    }

    const { data: maxRow } = await supabase
      .from("projects")
      .select("sort_order")
      .order("sort_order", { ascending: false })
      .limit(1)
      .maybeSingle();

    const nextSortOrder = (maxRow?.sort_order ?? -1) + 1;

    const { data, error } = await supabase
      .from("projects")
      .insert({
        ...parsed.data,
        sort_order: nextSortOrder,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: "A project with this slug already exists.",
        };
      }
      return { success: false, error: error.message };
    }

    const created = data as Project;
    revalidatePortfolioPaths([created.slug]);

    return { success: true, data: created };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to create project",
    };
  }
}

export async function updateProjectAction(
  id: string,
  input: ProjectInput
): Promise<ActionResult<Project>> {
  try {
    const { supabase } = await requireAdmin();
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return { success: false, error: "Invalid project ID" };
    }

    const parsed = projectInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid project payload",
      };
    }

    const { data: existing, error: fetchError } = await supabase
      .from("projects")
      .select("slug, thumbnail_url, images")
      .eq("id", idCheck.data)
      .maybeSingle();

    if (fetchError || !existing) {
      return { success: false, error: "Project not found" };
    }

    const { data, error } = await supabase
      .from("projects")
      .update(parsed.data)
      .eq("id", idCheck.data)
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          success: false,
          error: "A project with this slug already exists.",
        };
      }
      return { success: false, error: error.message };
    }

    const updated = data as Project;
    const previousPaths = extractProjectStoragePaths(
      existing.thumbnail_url,
      existing.images
    );
    const nextPaths = new Set(
      extractProjectStoragePaths(updated.thumbnail_url, updated.images)
    );
    const removedPaths = previousPaths.filter((path) => !nextPaths.has(path));
    if (removedPaths.length > 0) {
      await supabase.storage.from("project-thumbnails").remove(removedPaths);
    }

    revalidatePortfolioPaths([existing.slug, updated.slug]);

    return { success: true, data: updated };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to update project",
    };
  }
}

export async function deleteProjectAction(id: string): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdmin();
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return { success: false, error: "Invalid project ID" };
    }

    const { data: existing, error: fetchError } = await supabase
      .from("projects")
      .select("slug, thumbnail_url, images")
      .eq("id", idCheck.data)
      .maybeSingle();

    if (fetchError || !existing) {
      return { success: false, error: "Project not found" };
    }

    const { error } = await supabase
      .from("projects")
      .delete()
      .eq("id", idCheck.data);

    if (error) {
      return { success: false, error: error.message };
    }

    const objectPaths = extractProjectStoragePaths(
      existing.thumbnail_url,
      existing.images
    );
    if (objectPaths.length > 0) {
      await supabase.storage.from("project-thumbnails").remove(objectPaths);
    }

    revalidatePortfolioPaths([existing.slug]);
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to delete project",
    };
  }
}

export async function toggleProjectStatusAction(
  id: string
): Promise<ActionResult<Project>> {
  try {
    const { supabase } = await requireAdmin();
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return { success: false, error: "Invalid project ID" };
    }

    const { data: existing, error: fetchError } = await supabase
      .from("projects")
      .select("status, slug")
      .eq("id", idCheck.data)
      .maybeSingle();

    if (fetchError || !existing) {
      return { success: false, error: "Project not found" };
    }

    const nextStatus = existing.status === "published" ? "draft" : "published";

    const { data, error } = await supabase
      .from("projects")
      .update({ status: nextStatus })
      .eq("id", idCheck.data)
      .select("*")
      .single();

    if (error) {
      return { success: false, error: error.message };
    }

    const updated = data as Project;
    revalidatePortfolioPaths([updated.slug]);
    return { success: true, data: updated };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to toggle status",
    };
  }
}

export async function reorderProjectAction(
  id: string,
  direction: "up" | "down"
): Promise<ActionResult> {
  try {
    const { supabase } = await requireAdmin();
    const idCheck = uuidSchema.safeParse(id);
    if (!idCheck.success) {
      return { success: false, error: "Invalid project ID" };
    }

    const { data: rows, error: fetchError } = await supabase
      .from("projects")
      .select("id, sort_order, slug")
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (fetchError || !rows) {
      return { success: false, error: fetchError?.message ?? "Failed to load order" };
    }

    const currentIndex = rows.findIndex((row) => row.id === idCheck.data);
    if (currentIndex === -1) {
      return { success: false, error: "Project not found" };
    }

    const targetIndex =
      direction === "up" ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= rows.length) {
      return { success: true };
    }

    const reordered = [...rows];
    const [moved] = reordered.splice(currentIndex, 1);
    reordered.splice(targetIndex, 0, moved);

    const updates = reordered
      .map((row, index) => ({ id: row.id, nextOrder: index, prevOrder: row.sort_order }))
      .filter((item) => item.nextOrder !== item.prevOrder);

    for (const item of updates) {
      const { error: updateError } = await supabase
        .from("projects")
        .update({ sort_order: item.nextOrder })
        .eq("id", item.id);

      if (updateError) {
        return { success: false, error: updateError.message };
      }
    }

    revalidatePortfolioPaths([rows[currentIndex].slug, rows[targetIndex].slug]);
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to reorder projects",
    };
  }
}

export async function uploadThumbnailAction(
  formData: FormData
): Promise<ActionResult<{ url: string }>> {
  try {
    const { supabase } = await requireAdmin();
    const file = formData.get("file");

    if (!(file instanceof File) || file.size === 0) {
      return { success: false, error: "Please choose an image file to upload." };
    }

    if (
      !ALLOWED_IMAGE_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_TYPES)[number]
      )
    ) {
      return {
        success: false,
        error: "Unsupported image format. Use JPG, PNG, WebP, or AVIF.",
      };
    }

    if (file.size > MAX_IMAGE_BYTES) {
      return {
        success: false,
        error: "Image size must be 2 MB or smaller.",
      };
    }

    const ext = MIME_TO_EXT[file.type] ?? "webp";
    const filePath = `thumbnails/${Date.now()}-${randomUUID()}.${ext}`;

    const { error: uploadError } = await supabase.storage
      .from("project-thumbnails")
      .upload(filePath, file, {
        contentType: file.type,
        upsert: false,
      });

    if (uploadError) {
      return { success: false, error: uploadError.message };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("project-thumbnails").getPublicUrl(filePath);

    return { success: true, data: { url: publicUrl } };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Failed to upload image",
    };
  }
}

export async function signOutAction() {
  const supabase = await createServerSupabaseClient();
  await supabase.auth.signOut();
  redirect("/login");
}
