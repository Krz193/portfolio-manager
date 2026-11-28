export const PROJECT_CATEGORIES = [
  "Web App",
  "Mobile",
  "Design System",
] as const;

export type ProjectCategory = (typeof PROJECT_CATEGORIES)[number];

export type ProjectStatus = "draft" | "published";

export interface Project {
  id: string;
  title: string;
  slug: string;
  category: ProjectCategory;
  year: number;
  summary: string;
  case_study: string;
  thumbnail_url: string | null;
  tech_tags: string[];
  live_url: string | null;
  repo_url: string | null;
  status: ProjectStatus;
  sort_order: number;
  featured: boolean;
  created_at: string;
  updated_at: string;
}

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}
