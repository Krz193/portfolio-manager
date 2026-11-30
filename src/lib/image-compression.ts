import imageCompression from "browser-image-compression";
import { ALLOWED_IMAGE_TYPES } from "@/lib/validations/project";

const MAX_RAW_IMAGE_BYTES = 20 * 1024 * 1024;
const TARGET_MAX_SIZE_MB = 0.35;
const TARGET_MAX_BYTES = 350 * 1024;
const MAX_DIMENSION = 1920;
const INITIAL_QUALITY = 0.82;

export async function compressProjectImage(file: File): Promise<File> {
  if (
    !ALLOWED_IMAGE_TYPES.includes(
      file.type as (typeof ALLOWED_IMAGE_TYPES)[number]
    )
  ) {
    throw new Error("Unsupported image format. Use JPG, PNG, WebP, or AVIF.");
  }

  if (file.size > MAX_RAW_IMAGE_BYTES) {
    throw new Error("Image file is too large (max 20 MB before compression).");
  }

  const compressed = await imageCompression(file, {
    maxSizeMB: TARGET_MAX_SIZE_MB,
    maxWidthOrHeight: MAX_DIMENSION,
    useWebWorker: true,
    fileType: "image/webp",
    initialQuality: INITIAL_QUALITY,
  });

  if (compressed.size >= file.size && file.size <= TARGET_MAX_BYTES) {
    return file;
  }

  const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
  return new File([compressed], `${baseName}.webp`, {
    type: "image/webp",
    lastModified: Date.now(),
  });
}
