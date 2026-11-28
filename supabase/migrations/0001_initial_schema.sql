-- Portfolio Showcase & Admin Manager — Initial Schema & RLS
-- Tracked in Git under supabase/migrations/

create extension if not exists pgcrypto;

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  category text not null check (category in ('Web App', 'Mobile', 'Design System')),
  year integer not null check (year >= 2000 and year <= 2100),
  summary text not null,
  case_study text not null default '',
  thumbnail_url text,
  tech_tags text[] not null default '{}',
  live_url text,
  repo_url text,
  status text not null default 'draft' check (status in ('draft', 'published')),
  sort_order integer not null default 0,
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_projects_status_sort_order
  on public.projects (status, sort_order asc, created_at desc);

create index if not exists idx_projects_slug
  on public.projects (slug);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_projects_set_updated_at on public.projects;
create trigger trg_projects_set_updated_at
  before update on public.projects
  for each row
  execute function public.set_updated_at();

alter table public.projects enable row level security;

-- Public visitors can only read published projects.
drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects
  for select
  to anon, authenticated
  using (status = 'published');

-- Authenticated admin policies.
-- To enforce a single admin email directly at the DB layer as well, replace `true`
-- with: (auth.jwt() ->> 'email') = 'you@example.com'
drop policy if exists "Authenticated admin can read all projects" on public.projects;
create policy "Authenticated admin can read all projects"
  on public.projects
  for select
  to authenticated
  using (true);

drop policy if exists "Authenticated admin can insert projects" on public.projects;
create policy "Authenticated admin can insert projects"
  on public.projects
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated admin can update projects" on public.projects;
create policy "Authenticated admin can update projects"
  on public.projects
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated admin can delete projects" on public.projects;
create policy "Authenticated admin can delete projects"
  on public.projects
  for delete
  to authenticated
  using (true);

-- Storage bucket for project thumbnails (public read, authenticated write)
insert into storage.buckets (id, name, public)
values ('project-thumbnails', 'project-thumbnails', true)
on conflict (id) do nothing;

drop policy if exists "Public can view project thumbnails" on storage.objects;
create policy "Public can view project thumbnails"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'project-thumbnails');

drop policy if exists "Authenticated admin can upload project thumbnails" on storage.objects;
create policy "Authenticated admin can upload project thumbnails"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'project-thumbnails');

drop policy if exists "Authenticated admin can update project thumbnails" on storage.objects;
create policy "Authenticated admin can update project thumbnails"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'project-thumbnails')
  with check (bucket_id = 'project-thumbnails');

drop policy if exists "Authenticated admin can delete project thumbnails" on storage.objects;
create policy "Authenticated admin can delete project thumbnails"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'project-thumbnails');
