import Image from "next/image";
import { parsePlaceholderId } from "@/lib/placeholders";
import { PlaceholderIllustration } from "@/components/showcase/PlaceholderIllustration";

interface ProjectThumbnailProps {
  src: string | null;
  alt: string;
  category: string;
  year: number;
  sizes?: string;
  priority?: boolean;
  className?: string;
}

function isConfiguredSupabaseUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return (
      parsed.protocol === "https:" &&
      parsed.hostname.endsWith(".supabase.co") &&
      parsed.pathname.startsWith("/storage/v1/object/public/")
    );
  } catch {
    return false;
  }
}

export function ProjectThumbnail({
  src,
  alt,
  category,
  year,
  sizes = "(max-width: 768px) 100vw, 50vw",
  priority = false,
  className = "",
}: ProjectThumbnailProps) {
  if (!src) {
    return (
      <div
        className={`flex h-full w-full flex-col justify-between bg-stone-100 p-6 text-stone-500 ${className}`}
      >
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider">
          <span>{category}</span>
          <span>{year}</span>
        </div>
        <div className="border-t border-stone-200 pt-3 font-mono text-xs text-stone-400">
          Project preview
        </div>
      </div>
    );
  }

  const placeholderId = parsePlaceholderId(src);
  if (placeholderId) {
    return (
      <PlaceholderIllustration id={placeholderId} className={className} />
    );
  }

  if (isConfiguredSupabaseUrl(src)) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        priority={priority}
        className={`object-cover ${className}`}
      />
    );
  }

  // Fallback for manually entered non-Supabase external URLs not listed in next.config remotePatterns.
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      className={`h-full w-full object-cover ${className}`}
    />
  );
}
