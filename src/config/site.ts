export interface StackGroup {
  group: string;
  items: string[];
}

export interface SocialLink {
  label: string;
  href: string;
}

export const siteConfig = {
  name: "Aria Pratama",
  monogram: "AP",
  role: "Product Engineer & Design Technologist",
  headline: "Building resilient web products with editorial clarity.",
  subheadline:
    "Independent full-stack engineer focused on TypeScript systems, thoughtful interfaces, and fast, maintainable software.",
  location: "Jakarta, Indonesia",
  email: "hello@example.com",
  availability: {
    available: true,
    label: "Available for select Q1/Q2 projects",
  },
  about: {
    intro:
      "I partner with product teams and founders to take ideas from rough architecture to fast, accessible production software.",
    paragraphs: [
      "Over the past six years, I have worked across B2B SaaS platforms, mobile companions, and multi-brand design systems. My focus sits at the intersection of crisp visual hierarchy and reliable backend engineering.",
      "I prefer boring, proven infrastructure—typed APIs, strict database constraints, edge-cached rendering, and interfaces that stay fast without unnecessary complexity.",
    ],
  },
  coreStack: [
    {
      group: "Frontend & UI",
      items: ["Next.js (App Router)", "React", "TypeScript", "Tailwind CSS"],
    },
    {
      group: "Backend & Data",
      items: ["PostgreSQL", "Supabase", "Row-Level Security", "Zod"],
    },
    {
      group: "Craft & Delivery",
      items: ["Design Systems", "Accessibility (WCAG)", "Vercel", "CI/CD"],
    },
  ] satisfies StackGroup[],
  socials: [
    { label: "GitHub", href: "https://github.com" },
    { label: "LinkedIn", href: "https://linkedin.com" },
    { label: "X / Twitter", href: "https://x.com" },
  ] satisfies SocialLink[],
} as const;
