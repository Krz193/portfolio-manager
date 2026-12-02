-- Personal Zero-Knowledge Password Manager Vault — Schema, Strict RLS & Rate Limiting

create table if not exists public.vault_configs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  kdf_salt text not null,
  kdf_iterations integer not null check (kdf_iterations >= 600000 and kdf_iterations <= 2000000),
  encrypted_vault_key text not null,
  vault_key_iv text not null,
  recovery_encrypted_vault_key text not null,
  recovery_key_iv text not null,
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_vault_configs_set_updated_at on public.vault_configs;
create trigger trg_vault_configs_set_updated_at
  before update on public.vault_configs
  for each row
  execute function public.set_updated_at();

alter table public.vault_configs enable row level security;

drop policy if exists "Vault owner with AAL2 can read config" on public.vault_configs;
create policy "Vault owner with AAL2 can read config"
  on public.vault_configs
  for select
  to authenticated
  using (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "Vault owner with AAL2 can insert config" on public.vault_configs;
create policy "Vault owner with AAL2 can insert config"
  on public.vault_configs
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "Vault owner with AAL2 can update config" on public.vault_configs;
create policy "Vault owner with AAL2 can update config"
  on public.vault_configs
  for update
  to authenticated
  using (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  )
  with check (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "Vault owner with AAL2 can delete config" on public.vault_configs;
create policy "Vault owner with AAL2 can delete config"
  on public.vault_configs
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

create table if not exists public.vault_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ciphertext text not null,
  iv text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_vault_entries_user_id_updated_at
  on public.vault_entries (user_id, updated_at desc);

drop trigger if exists trg_vault_entries_set_updated_at on public.vault_entries;
create trigger trg_vault_entries_set_updated_at
  before update on public.vault_entries
  for each row
  execute function public.set_updated_at();

alter table public.vault_entries enable row level security;

drop policy if exists "Vault owner with AAL2 can read entries" on public.vault_entries;
create policy "Vault owner with AAL2 can read entries"
  on public.vault_entries
  for select
  to authenticated
  using (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "Vault owner with AAL2 can insert entries" on public.vault_entries;
create policy "Vault owner with AAL2 can insert entries"
  on public.vault_entries
  for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "Vault owner with AAL2 can update entries" on public.vault_entries;
create policy "Vault owner with AAL2 can update entries"
  on public.vault_entries
  for update
  to authenticated
  using (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  )
  with check (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

drop policy if exists "Vault owner with AAL2 can delete entries" on public.vault_entries;
create policy "Vault owner with AAL2 can delete entries"
  on public.vault_entries
  for delete
  to authenticated
  using (
    auth.uid() = user_id
    and (auth.jwt() ->> 'aal') = 'aal2'
  );

-- Persistent rate-limiting table (no direct client policies; accessed via SECURITY DEFINER RPC)
create table if not exists public.vault_rate_limits (
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  window_start timestamptz not null default now(),
  count integer not null default 1,
  primary key (user_id, action)
);

alter table public.vault_rate_limits enable row level security;

create or replace function public.check_vault_rate_limit(
  p_action text,
  p_limit integer,
  p_window_seconds integer
)
returns table (
  allowed boolean,
  retry_after_seconds integer
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_now timestamptz := now();
  v_window_start timestamptz;
  v_count integer;
begin
  if v_user_id is null or p_limit <= 0 or p_window_seconds <= 0 or char_length(btrim(coalesce(p_action, ''))) = 0 then
    return query select false, greatest(1, coalesce(p_window_seconds, 60));
    return;
  end if;

  insert into public.vault_rate_limits as vrl (user_id, action, window_start, count)
  values (v_user_id, p_action, v_now, 1)
  on conflict (user_id, action)
  do update set
    window_start = case
      when vrl.window_start + make_interval(secs => p_window_seconds) <= v_now then v_now
      else vrl.window_start
    end,
    count = case
      when vrl.window_start + make_interval(secs => p_window_seconds) <= v_now then 1
      else vrl.count + 1
    end
  returning vrl.window_start, vrl.count into v_window_start, v_count;

  if v_count <= p_limit then
    return query select true, 0;
  else
    return query select
      false,
      greatest(1, ceil(extract(epoch from (v_window_start + make_interval(secs => p_window_seconds) - v_now)))::integer);
  end if;
end;
$$;

revoke all on function public.check_vault_rate_limit(text, integer, integer) from public;
grant execute on function public.check_vault_rate_limit(text, integer, integer) to authenticated;
