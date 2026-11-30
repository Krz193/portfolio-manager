export interface StackGroup {
  group: string;
  items: string[];
}

export interface SocialLink {
  label: string;
  href: string;
}

export const siteConfig = {
  name: "I Gede Krusiawan Budi",
  monogram: "IGKB",
  role: "Full-stack Developer",
  headline: "Full-Stack Developer. Backend at Heart.",
  subheadline:
    "Building reliable APIs, database architectures, and modern web apps with Laravel, Next.js, TypeScript, Supabase, and custom WordPress (Elementor & ACF).",
  location: "Bali, Indonesia",
  email: "krusiawan.budi@outlook.co.id",
  availability: {
    available: true,
    label: "Available for work",
  },
  about: {
    intro:
      "I'm I Gede Krusiawan Budi, a software developer from Bali focused on backend architecture and full-stack web development. I design clean APIs, PostgreSQL/Supabase schemas, and responsive interfaces—ranging from BaliEcoGrade (an AI waste-sorting platform for Bali) and Dewata Engineers Club at Eivern to Task Tracker (Laravel).",
    paragraphs: [
      "I'm I Gede Krusiawan Budi (Krusiawan), a Backend & Full-Stack Developer with experience at Eivern building production web applications, including Dewata Engineers Club—a community platform connecting technicians and engineers across Bali. My core strength sits on the server side—API design, relational databases, authentication, and storage pipelines—using PHP/Laravel, Next.js (TypeScript), and Supabase (PostgreSQL).",
      "Beyond backend systems, I build end-to-end products across React / Inertia.js, Flutter, and custom WordPress (Elementor & ACF). Highlights include engineering the backend, Supabase RLS/storage, and admin moderation pipeline for BaliEcoGrade (AI computer-vision waste classification tailored to Balinese ceremonial waste), contributing to Dewata Engineers Club at Eivern, and building real-time Laravel productivity tools.",
    ],
  },
  coreStack: [
    {
      group: "Frontend & UI",
      items: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    },
    {
      group: "Backend & Data",
      items: ["PostgreSQL", "MySQL", "Supabase", "PHP", "Laravel"],
    },
    {
      group: "Craft & Delivery",
      items: [ "Vercel", "CI/CD", "Git", "GitHub", "Firebase"],
    },
  ] satisfies StackGroup[],
  socials: [
    { label: "GitHub", href: "https://github.com/Krz193/" },
    { label: "LinkedIn", href: "https://www.linkedin.com/in/igkr-budi/" },
    // { label: "X / Twitter", href: "https://x.com" },
  ] satisfies SocialLink[],
} as const;
