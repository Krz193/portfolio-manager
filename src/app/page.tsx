import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Mail, MapPin } from "lucide-react";
import { siteConfig } from "@/config/site";
import { getPublishedProjects } from "@/lib/supabase/public";
import { WorkGrid } from "@/components/showcase/WorkGrid";

export const revalidate = 3600;

export default async function HomePage() {
  const projects = await getPublishedProjects();

  return (
    <div className="min-h-screen bg-[#FAFAF9] text-[#111110]">
      <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAFAF9]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#111110]"
          >
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-stone-300 bg-white font-mono text-xs font-medium">
              {siteConfig.monogram}
            </span>
            <span>{siteConfig.name}</span>
          </Link>

          <nav className="flex items-center gap-6 text-sm text-stone-600">
            <a
              href="#work"
              className="transition-colors hover:text-[#111110]"
            >
              Work
            </a>
            <a
              href="#about"
              className="transition-colors hover:text-[#111110]"
            >
              About
            </a>
            <a
              href="#contact"
              className="transition-colors hover:text-[#111110]"
            >
              Contact
            </a>
            <Link
              href="/admin"
              className="rounded-full border border-stone-200 bg-white px-3 py-1 font-mono text-xs text-stone-600 transition-colors hover:border-stone-400 hover:text-[#111110]"
            >
              Admin
            </Link>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6">
        {/* Hero Section */}
        <section className="border-b border-stone-200 py-16 md:py-24">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5">
              <span className="relative flex h-2 w-2">
                {siteConfig.availability.available && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
                )}
                <span
                  className={`relative inline-flex h-2 w-2 rounded-full ${
                    siteConfig.availability.available
                      ? "bg-[#16A34A]"
                      : "bg-stone-400"
                  }`}
                />
              </span>
              <span className="font-mono text-xs text-stone-700">
                {siteConfig.availability.label}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 font-mono text-xs text-stone-500">
              <MapPin className="h-3.5 w-3.5" />
              <span>{siteConfig.location}</span>
            </div>
          </div>

          <div className="mt-10 max-w-4xl">
            <p className="font-mono text-xs uppercase tracking-widest text-stone-500">
              {siteConfig.role}
            </p>
            <h1 className="mt-4 text-4xl font-semibold leading-[1.08] tracking-tight text-[#111110] sm:text-5xl md:text-6xl">
              {siteConfig.headline}
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-relaxed text-stone-600 sm:text-lg">
              {siteConfig.subheadline}
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-3">
            <a
              href="#work"
              className="inline-flex items-center gap-2 rounded-full bg-[#111110] px-5 py-2.5 text-sm font-medium text-[#FAFAF9] transition-colors hover:bg-stone-800"
            >
              <span>Selected Work</span>
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <a
              href={`mailto:${siteConfig.email}`}
              className="inline-flex items-center gap-2 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-medium text-[#111110] transition-colors hover:border-stone-500"
            >
              <Mail className="h-4 w-4 text-stone-500" />
              <span>Get in Touch</span>
            </a>
          </div>
        </section>

        {/* Selected Work Section */}
        <section id="work" className="border-b border-stone-200 py-16 md:py-20">
          <div className="mb-10 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-stone-500">
                01 / Portfolio
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#111110] sm:text-3xl">
                Selected Work
              </h2>
            </div>
            <p className="max-w-md text-sm text-stone-600">
              Production web applications, mobile tools, and component systems
              documented with architectural context.
            </p>
          </div>

          <WorkGrid projects={projects} />
        </section>

        {/* About & Core Stack Section */}
        <section id="about" className="border-b border-stone-200 py-16 md:py-20">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-mono text-xs uppercase tracking-widest text-stone-500">
                02 / Profile
              </p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-[#111110] sm:text-3xl">
                About &amp; Core Stack
              </h2>
              <p className="mt-5 text-base font-medium leading-relaxed text-[#111110]">
                {siteConfig.about.intro}
              </p>
              <div className="mt-4 space-y-4 text-sm leading-relaxed text-stone-600">
                {siteConfig.about.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-7 lg:grid-cols-3">
              {siteConfig.coreStack.map((group, idx) => (
                <div
                  key={group.group}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5"
                >
                  <div>
                    <span className="font-mono text-[11px] uppercase tracking-wider text-stone-400">
                      0{idx + 1}
                    </span>
                    <h3 className="mt-2 text-sm font-semibold text-[#111110]">
                      {group.group}
                    </h3>
                  </div>
                  <ul className="mt-6 space-y-2 border-t border-stone-100 pt-4">
                    {group.items.map((item) => (
                      <li
                        key={item}
                        className="font-mono text-xs text-stone-600"
                      >
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer id="contact" className="mx-auto max-w-6xl px-6 py-12">
        <div className="flex flex-col justify-between gap-8 rounded-2xl border border-stone-200 bg-white p-8 md:flex-row md:items-center">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-stone-500">
              03 / Contact
            </p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#111110]">
              Have a product or system in mind?
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Reach out directly at{" "}
              <a
                href={`mailto:${siteConfig.email}`}
                className="font-medium text-[#111110] underline decoration-stone-300 underline-offset-4 hover:decoration-[#111110]"
              >
                {siteConfig.email}
              </a>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {siteConfig.socials.map((social) => (
              <a
                key={social.label}
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3.5 py-1.5 font-mono text-xs text-stone-700 transition-colors hover:border-stone-400 hover:text-[#111110]"
              >
                <span>{social.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col items-start justify-between gap-2 font-mono text-xs text-stone-500 sm:flex-row sm:items-center">
          <span>
            &copy; {new Date().getFullYear()} {siteConfig.name}
          </span>
          <span>Built with Next.js, Supabase &amp; Tailwind CSS</span>
        </div>
      </footer>
    </div>
  );
}
