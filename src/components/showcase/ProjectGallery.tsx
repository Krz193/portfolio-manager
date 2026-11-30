"use client";

import { useMemo, useState } from "react";
import { isPlaceholderThumbnail } from "@/lib/placeholders";
import { ProjectThumbnail } from "@/components/showcase/ProjectThumbnail";

interface ProjectGalleryProps {
  images: string[];
  thumbnailUrl: string | null;
  title: string;
  category: string;
  year: number;
}

export function ProjectGallery({
  images,
  thumbnailUrl,
  title,
  category,
  year,
}: ProjectGalleryProps) {
  const galleryImages = useMemo(() => {
    const ordered = [
      ...(thumbnailUrl && !isPlaceholderThumbnail(thumbnailUrl)
        ? [thumbnailUrl]
        : []),
      ...(Array.isArray(images)
        ? images.filter((url) => !isPlaceholderThumbnail(url))
        : []),
    ];
    return Array.from(new Set(ordered.filter(Boolean)));
  }, [images, thumbnailUrl]);

  const [activeIndex, setActiveIndex] = useState(0);

  if (galleryImages.length === 0) {
    return null;
  }

  const currentSrc = galleryImages[activeIndex] ?? null;

  return (
    <div className="mt-10">
      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
        <ProjectThumbnail
          src={currentSrc}
          alt={
            galleryImages.length > 1
              ? `${title} — image ${activeIndex + 1}`
              : title
          }
          category={category}
          year={year}
          sizes="(max-width: 896px) 100vw, 896px"
          priority
        />
      </div>

      {galleryImages.length > 1 && (
        <div
          className="mt-3 grid grid-cols-4 gap-2.5 sm:grid-cols-6"
          role="tablist"
          aria-label="Project gallery thumbnails"
        >
          {galleryImages.map((url, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={url}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`View image ${index + 1}`}
                onClick={() => setActiveIndex(index)}
                className={`relative aspect-[16/10] overflow-hidden rounded-xl border bg-stone-100 transition-all ${
                  isActive
                    ? "border-[#111110] ring-1 ring-[#111110]"
                    : "border-stone-200 opacity-70 hover:opacity-100"
                }`}
              >
                <ProjectThumbnail
                  src={url}
                  alt={`${title} thumbnail ${index + 1}`}
                  category={category}
                  year={year}
                  sizes="150px"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
