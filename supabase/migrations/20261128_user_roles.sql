-- Apply to the application's Supabase project. Only trusted operators grant roles.
create table if not exists public.user_roles (
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('issuer','verifier','investor','admin')),
  granted_at timestamptz not null default now(),
  primary key (user_id, role)
);
alter table public.user_roles enable row level security;
revoke all on public.user_roles from anon, authenticated;
grant select on public.user_roles to authenticated;
drop policy if exists "Read own roles" on public.user_roles;
create policy "Read own roles" on public.user_roles for select to authenticated
  using (user_id = (select auth.uid()));
