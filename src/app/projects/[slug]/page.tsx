import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Code2, ExternalLink } from "lucide-react";
import { siteConfig } from "@/config/site";
import { getPublishedProjectBySlug } from "@/lib/supabase/public";
import { ProjectThumbnail } from "@/components/showcase/ProjectThumbnail";

export const revalidate = 3600;

interface ProjectDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ProjectDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);

  if (!project) {
    return {
      title: "Project Not Found",
    };
  }

  return {
    title: project.title,
    description: project.summary,
  };
}

export default async function ProjectDetailPage({
  params,
}: ProjectDetailPageProps) {
  const { slug } = await params;
  const project = await getPublishedProjectBySlug(slug);

  if (!project) {
    notFound();
  }

  const paragraphs = project.case_study
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111110]">
      <header className="border-b border-stone-200 bg-[#FAFAF9]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2 font-mono text-xs text-stone-600 transition-colors hover:text-[#111110]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Selected Work</span>
          </Link>

          <Link
            href="/"
            className="text-sm font-semibold tracking-tight text-[#111110]"
          >
            {siteConfig.name}
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-12 md:py-16">
        <div className="flex flex-wrap items-center gap-2.5 font-mono text-xs uppercase tracking-wider text-stone-500">
          <span>{project.category}</span>
          <span aria-hidden="true">/</span>
          <span>{project.year}</span>
          {project.featured && (
            <>
              <span aria-hidden="true">/</span>
              <span className="rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[10px] text-stone-700">
                Featured
              </span>
            </>
          )}
        </div>

        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-[#111110] sm:text-4xl md:text-5xl">
          {project.title}
        </h1>

        <p className="mt-5 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
          {project.summary}
        </p>

        {(project.live_url || project.repo_url) && (
          <div className="mt-8 flex flex-wrap items-center gap-3">
            {project.live_url && (
              <a
                href={project.live_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full bg-[#111110] px-5 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Live Demo</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            {project.repo_url && (
              <a
                href={project.repo_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-[#111110] transition-colors hover:border-stone-500"
              >
                <Code2 className="h-4 w-4 text-stone-600" />
                <span>Repository</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-stone-500" />
              </a>
            )}
          </div>
        )}

        <div className="relative mt-10 aspect-[16/9] overflow-hidden rounded-2xl border border-stone-200 bg-stone-100">
          <ProjectThumbnail
            src={project.thumbnail_url}
            alt={project.title}
            category={project.category}
            year={project.year}
            sizes="(max-width: 896px) 100vw, 896px"
            priority
          />
        </div>

        <div className="mt-10 grid grid-cols-1 gap-10 border-t border-stone-200 pt-10 md:grid-cols-12">
          <aside className="md:col-span-4">
            <h2 className="font-mono text-xs uppercase tracking-widest text-stone-500">
              Tech Stack
            </h2>
            {project.tech_tags.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {project.tech_tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-md border border-stone-200 bg-white px-2.5 py-1 font-mono text-xs text-stone-700"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm text-stone-500">No tags listed.</p>
            )}
          </aside>

          <article className="md:col-span-8">
            <h2 className="font-mono text-xs uppercase tracking-widest text-stone-500">
              Case Study
            </h2>
            {paragraphs.length > 0 ? (
              <div className="mt-4 space-y-5 text-base leading-relaxed text-stone-700">
                {paragraphs.map((paragraph, index) => (
                  <p key={index} className="whitespace-pre-line">
                    {paragraph}
                  </p>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-sm leading-relaxed text-stone-500">
                Detailed case study notes have not been added yet.
              </p>
            )}
          </article>
        </div>
      </main>
    </div>
  );
}
