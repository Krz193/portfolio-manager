import { z } from "zod";
import { isPlaceholderThumbnail } from "@/lib/placeholders";

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
] as const;

export const MAX_IMAGE_BYTES = 2 * 1024 * 1024; // 2 MB

const optionalHttpUrlSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (!val ? null : val))
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "URL must start with http:// or https://" }
  );

const httpsUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Image URL must be a valid https:// URL" }
  );

const optionalThumbnailSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .transform((val) => (!val ? null : val))
  .refine(
    (val) => {
      if (!val || isPlaceholderThumbnail(val)) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    {
      message:
        "Thumbnail must be a valid https:// URL or placeholder illustration",
    }
  );

export const projectInputSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, "Title must be at least 2 characters")
    .max(120, "Title must be at most 120 characters"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters")
    .max(100, "Slug must be at most 100 characters")
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug may only contain lowercase letters, numbers, and single hyphens"
    ),
  category: z
    .string()
    .trim()
    .min(1, "Category is required")
    .max(50, "Category must be at most 50 characters"),
  year: z.coerce
    .number()
    .int("Year must be a whole number")
    .min(2000, "Year must be 2000 or later")
    .max(2100, "Year must be 2100 or earlier"),
  summary: z
    .string()
    .trim()
    .min(10, "Summary must be at least 10 characters")
    .max(400, "Summary must be at most 400 characters"),
  case_study: z
    .string()
    .trim()
    .max(10000, "Description must be at most 10,000 characters")
    .default(""),
  thumbnail_url: optionalThumbnailSchema,
  images: z
    .array(httpsUrlSchema)
    .max(10, "Maximum 10 images allowed")
    .default([]),
  tech_tags: z
    .array(z.string().trim().min(1).max(32))
    .max(12, "Maximum 12 tech tags allowed")
    .default([]),
  live_url: optionalHttpUrlSchema,
  repo_url: optionalHttpUrlSchema,
  status: z.enum(["draft", "published"]).default("draft"),
  featured: z.boolean().default(false),
});

export type ProjectInput = z.input<typeof projectInputSchema>;
export type ValidatedProjectInput = z.output<typeof projectInputSchema>;

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}
