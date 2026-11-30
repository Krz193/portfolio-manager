"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ExternalLink } from "lucide-react";
import type { Project } from "@/lib/types";
import { ProjectThumbnail } from "@/components/showcase/ProjectThumbnail";

type FilterOption = "All" | string;

interface WorkGridProps {
  projects: Project[];
}

export function WorkGrid({ projects }: WorkGridProps) {
  const [activeCategory, setActiveCategory] = useState<FilterOption>("All");

  const { filterOptions, counts } = useMemo(() => {
    const map: Record<string, number> = {
      All: projects.length,
    };
    const categories: string[] = [];

    for (const project of projects) {
      const cat = project.category.trim();
      if (!cat) continue;
      if (map[cat] === undefined) {
        categories.push(cat);
        map[cat] = 0;
      }
      map[cat] += 1;
    }

    return {
      filterOptions: ["All", ...categories] as FilterOption[],
      counts: map,
    };
  }, [projects]);

  const filteredProjects = useMemo(() => {
    if (activeCategory === "All") {
      return projects;
    }
    return projects.filter(
      (project) => project.category.trim() === activeCategory
    );
  }, [activeCategory, projects]);

  const featuredSlug = useMemo(() => {
    if (activeCategory !== "All") return null;
    const firstFeatured = filteredProjects.find((item) => item.featured);
    return firstFeatured?.slug ?? null;
  }, [activeCategory, filteredProjects]);

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div
          className="flex flex-wrap items-center gap-2"
          role="tablist"
          aria-label="Filter projects by category"
        >
          {filterOptions.map((option) => {
            const isActive = activeCategory === option;
            return (
              <button
                key={option}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCategory(option)}
                className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 font-mono text-xs transition-colors duration-150 ${
                  isActive
                    ? "border-[#111110] bg-[#111110] text-[#FAFAF9]"
                    : "border-stone-200 bg-white text-stone-600 hover:border-stone-400 hover:text-[#111110]"
                }`}
              >
                <span>{option}</span>
                <span
                  className={
                    isActive ? "text-stone-300" : "text-stone-400"
                  }
                >
                  {counts[option]}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {filteredProjects.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-12 text-center">
          <p className="font-mono text-xs uppercase tracking-widest text-stone-400">
            No projects published
          </p>
          <p className="mt-2 text-sm text-stone-600">
            {activeCategory === "All"
              ? "Published case studies will appear here once added from the admin manager."
              : `No published projects in the ${activeCategory} category yet.`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredProjects.map((project, index) => {
            const isHeroBento = project.slug === featuredSlug;

            return (
              <article
                key={project.id}
                className={`group flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-stone-400 ${
                  isHeroBento ? "md:col-span-2 md:grid md:grid-cols-12" : ""
                }`}
              >
                <Link
                  href={`/projects/${project.slug}`}
                  className={`relative block overflow-hidden border-b border-stone-200 bg-stone-100 ${
                    isHeroBento
                      ? "aspect-[16/10] md:col-span-7 md:aspect-auto md:min-h-[340px] md:border-b-0 md:border-r"
                      : "aspect-[16/10]"
                  }`}
                >
                  <ProjectThumbnail
                    src={project.thumbnail_url}
                    alt={project.title}
                    category={project.category}
                    year={project.year}
                    priority={index === 0}
                    sizes={
                      isHeroBento
                        ? "(max-width: 768px) 100vw, 58vw"
                        : "(max-width: 768px) 100vw, 48vw"
                    }
                    className="transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                </Link>

                <div
                  className={`flex flex-1 flex-col justify-between p-6 ${
                    isHeroBento ? "md:col-span-5 md:p-8" : ""
                  }`}
                >
                  <Link href={`/projects/${project.slug}`} className="block">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-stone-500">
                        <span>{project.category}</span>
                        <span aria-hidden="true">/</span>
                        <span>{project.year}</span>
                      </div>
                      {project.featured && (
                        <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-stone-600">
                          Featured
                        </span>
                      )}
                    </div>

                    <h3
                      className={`mt-4 font-semibold tracking-tight text-[#111110] ${
                        isHeroBento ? "text-2xl md:text-3xl" : "text-xl"
                      }`}
                    >
                      {project.title}
                    </h3>

                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-stone-600">
                      {project.summary}
                    </p>
                  </Link>

                  <div className="mt-6 flex items-end justify-between gap-4 border-t border-stone-100 pt-4">
                    <div className="flex flex-wrap gap-1.5">
                      {project.tech_tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-700"
                        >
                          {tag}
                        </span>
                      ))}
                      {project.tech_tags.length > 4 && (
                        <span className="rounded-md px-1.5 py-0.5 font-mono text-[11px] text-stone-400">
                          +{project.tech_tags.length - 4}
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 items-center gap-3">
                      {project.live_url && (
                        <a
                          href={project.live_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open ${project.title} live site`}
                          className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 font-mono text-[11px] text-stone-600 transition-colors hover:border-[#111110] hover:text-[#111110]"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span>Live</span>
                        </a>
                      )}

                      <Link
                        href={`/projects/${project.slug}`}
                        className="inline-flex items-center gap-1 font-mono text-xs text-stone-500 transition-colors hover:text-[#111110]"
                      >
                        Read
                        <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
