-- Add multiple gallery images support to public.projects

alter table public.projects
  add column if not exists images text[] not null default '{}';

-- Backfill existing single thumbnail_url into images array
update public.projects
set images = array[thumbnail_url]
where thumbnail_url is not null
  and thumbnail_url <> ''
  and coalesce(array_length(images, 1), 0) = 0;
