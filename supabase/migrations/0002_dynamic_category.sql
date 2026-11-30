-- Allow arbitrary non-empty user-defined categories on public.projects

alter table public.projects
  drop constraint if exists projects_category_check;

alter table public.projects
  add constraint projects_category_non_empty
  check (char_length(btrim(category)) > 0);
