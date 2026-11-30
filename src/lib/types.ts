export type ProjectCategory = string;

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
  images: string[];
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
