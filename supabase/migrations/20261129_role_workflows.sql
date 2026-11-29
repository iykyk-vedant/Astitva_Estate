-- Fictional, off-chain workflow records for the Astitva Estate demo.
-- No KYC, payment, title, or token issuance data is stored by this migration.

create or replace function public.has_demo_role(p_role text)
returns boolean
language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = auth.uid() and role = p_role
  );
$$;
revoke all on function public.has_demo_role(text) from public, anon;
grant execute on function public.has_demo_role(text) to authenticated;

create table if not exists public.demo_assets (
  id uuid primary key default gen_random_uuid(),
  issuer_id uuid not null references auth.users(id) on delete restrict,
  name text not null check (char_length(name) between 3 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  city text not null check (char_length(city) between 2 and 80),
  locality text not null check (char_length(locality) between 2 and 100),
  property_type text not null check (property_type in ('commercial','industrial','residential','warehouse')),
  area_sqft numeric(14,2) not null check (area_sqft > 0),
  created_at timestamptz not null default now()
);
alter table public.demo_assets enable row level security;
revoke all on public.demo_assets from anon, authenticated;
grant select, insert on public.demo_assets to authenticated;

create table if not exists public.asset_documents (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.demo_assets(id) on delete restrict,
  uploader_id uuid not null references auth.users(id) on delete restrict,
  document_type text not null check (document_type in ('property_card','sale_deed','index_ii','encumbrance_certificate','approved_plans','occupancy_certificate','property_tax_receipt','valuation_report','lease_agreement','valuation','lease','title_search','distribution','other')),
  version integer not null check (version > 0),
  file_name text not null check (char_length(file_name) between 1 and 180),
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png','image/webp')),
  size_bytes integer not null check (size_bytes between 1 and 10485760),
  sha256 text not null check (sha256 ~ '^[0-9a-f]{64}$'),
  storage_path text not null unique,
  supersedes_id uuid references public.asset_documents(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (asset_id, document_type, version)
);
alter table public.asset_documents enable row level security;
revoke all on public.asset_documents from anon, authenticated;
grant select, insert on public.asset_documents to authenticated;

create table if not exists public.asset_submissions (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.demo_assets(id) on delete restrict,
  issuer_id uuid not null references auth.users(id) on delete restrict,
  document_ids uuid[] not null check (cardinality(document_ids) > 0),
  manifest_sha256 text not null check (manifest_sha256 ~ '^[0-9a-f]{64}$'),
  submitted_at timestamptz not null default now()
);
alter table public.asset_submissions enable row level security;
revoke all on public.asset_submissions from anon, authenticated;
grant select, insert on public.asset_submissions to authenticated;

create table if not exists public.asset_reviews (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.demo_assets(id) on delete restrict,
  submission_id uuid not null references public.asset_submissions(id) on delete restrict,
  reviewer_id uuid not null references auth.users(id) on delete restrict,
  decision text not null check (decision in ('approved','changes_requested','rejected')),
  rationale text not null check (char_length(rationale) between 10 and 2000),
  created_at timestamptz not null default now()
);
alter table public.asset_reviews enable row level security;
revoke all on public.asset_reviews from anon, authenticated;
grant select, insert on public.asset_reviews to authenticated;

create table if not exists public.offering_proposals (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.demo_assets(id) on delete restrict,
  issuer_id uuid not null references auth.users(id) on delete restrict,
  title text not null check (char_length(title) between 3 and 120),
  summary text not null check (char_length(summary) between 10 and 2000),
  rights_summary text not null check (char_length(rights_summary) between 10 and 2000),
  created_at timestamptz not null default now()
);
alter table public.offering_proposals enable row level security;
revoke all on public.offering_proposals from anon, authenticated;
grant select, insert on public.offering_proposals to authenticated;

create table if not exists public.offering_reviews (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references public.demo_assets(id) on delete restrict,
  proposal_id uuid not null references public.offering_proposals(id) on delete restrict,
  reviewer_id uuid not null references auth.users(id) on delete restrict,
  decision text not null check (decision in ('approved','changes_requested','rejected')),
  rationale text not null check (char_length(rationale) between 10 and 2000),
  created_at timestamptz not null default now()
);
alter table public.offering_reviews enable row level security;
revoke all on public.offering_reviews from anon, authenticated;
grant select, insert on public.offering_reviews to authenticated;

create table if not exists public.demo_interest_requests (
  id uuid primary key default gen_random_uuid(),
  investor_id uuid not null references auth.users(id) on delete restrict,
  asset_id uuid not null references public.demo_assets(id) on delete restrict,
  proposal_id uuid not null references public.offering_proposals(id) on delete restrict,
  created_at timestamptz not null default now(),
  unique (investor_id, proposal_id)
);
alter table public.demo_interest_requests enable row level security;
revoke all on public.demo_interest_requests from anon, authenticated;
grant select, insert on public.demo_interest_requests to authenticated;

create table if not exists public.workflow_audit_events (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  actor_role text not null check (actor_role in ('issuer','verifier','investor','admin','system')),
  event_type text not null,
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.workflow_audit_events enable row level security;
revoke all on public.workflow_audit_events from anon, authenticated;
grant select on public.workflow_audit_events to authenticated;
grant select, insert on public.workflow_audit_events to service_role;

grant select, insert, delete on public.user_roles to service_role;

create or replace function public.asset_is_public(p_asset_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1
    from public.asset_submissions s
    join lateral (
      select r.decision from public.asset_reviews r
      where r.submission_id = s.id
      order by r.created_at desc, r.id desc limit 1
    ) latest_review on true
    where s.asset_id = p_asset_id
      and latest_review.decision = 'approved'
      and s.id = (
        select current_submission.id from public.asset_submissions current_submission
        where current_submission.asset_id = p_asset_id
        order by current_submission.submitted_at desc, current_submission.id desc limit 1
      )
  );
$$;
revoke all on function public.asset_is_public(uuid) from public, anon;
grant execute on function public.asset_is_public(uuid) to authenticated;

create or replace function public.asset_document_is_public(p_asset_id uuid, p_document_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select public.asset_is_public(p_asset_id) and exists (
    select 1 from public.asset_submissions s
    where s.asset_id = p_asset_id
      and s.id = (
        select current_submission.id from public.asset_submissions current_submission
        where current_submission.asset_id = p_asset_id
        order by current_submission.submitted_at desc, current_submission.id desc limit 1
      )
      and p_document_id = any(s.document_ids)
  );
$$;
revoke all on function public.asset_document_is_public(uuid, uuid) from public, anon;
grant execute on function public.asset_document_is_public(uuid, uuid) to authenticated;

create or replace function public.offering_proposal_is_public(p_proposal_id uuid)
returns boolean language sql stable security definer
set search_path = pg_catalog, public
as $$
  select exists (
    select 1 from public.offering_proposals p
    join lateral (
      select r.decision from public.offering_reviews r
      where r.proposal_id = p.id
      order by r.created_at desc, r.id desc limit 1
    ) latest_review on true
    where p.id = p_proposal_id
      and latest_review.decision = 'approved'
      and public.asset_is_public(p.asset_id)
  );
$$;
revoke all on function public.offering_proposal_is_public(uuid) from public, anon;
grant execute on function public.offering_proposal_is_public(uuid) to authenticated;

create or replace function public.validate_asset_submission()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  owner_id uuid;
  valid_docs integer;
begin
  if new.issuer_id <> auth.uid() or not public.has_demo_role('issuer') then
    raise exception 'Only the authenticated issuer may submit this asset';
  end if;
  select issuer_id into owner_id from public.demo_assets where id = new.asset_id;
  if owner_id is null or owner_id <> new.issuer_id then
    raise exception 'Asset ownership does not match submission';
  end if;
  select count(*) into valid_docs from public.asset_documents
    where asset_id = new.asset_id and uploader_id = new.issuer_id and id = any(new.document_ids);
  if valid_docs <> cardinality(new.document_ids) then
    raise exception 'Submission must reference only this asset’s uploaded documents';
  end if;
  return new;
end;
$$;
create trigger validate_asset_submission_before_insert
before insert on public.asset_submissions
for each row execute function public.validate_asset_submission();

create or replace function public.validate_asset_review()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  issuer uuid;
  submission_asset uuid;
begin
  if new.reviewer_id <> auth.uid() or not public.has_demo_role('verifier') then
    raise exception 'Only the authenticated verifier may review evidence';
  end if;
  select issuer_id into issuer from public.demo_assets where id = new.asset_id;
  select asset_id into submission_asset from public.asset_submissions where id = new.submission_id;
  if issuer is null or issuer = new.reviewer_id or submission_asset <> new.asset_id then
    raise exception 'Review violates asset ownership or submission scope';
  end if;
  return new;
end;
$$;
create trigger validate_asset_review_before_insert
before insert on public.asset_reviews
for each row execute function public.validate_asset_review();

create or replace function public.validate_offering_proposal()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  issuer uuid;
begin
  if new.issuer_id <> auth.uid() or not public.has_demo_role('issuer') then
    raise exception 'Only the authenticated issuer may propose this record';
  end if;
  select issuer_id into issuer from public.demo_assets where id = new.asset_id;
  if issuer is null or issuer <> new.issuer_id or not public.asset_is_public(new.asset_id) then
    raise exception 'The issuer can propose only for its own reviewed asset';
  end if;
  return new;
end;
$$;
create trigger validate_offering_proposal_before_insert
before insert on public.offering_proposals
for each row execute function public.validate_offering_proposal();

create or replace function public.validate_offering_review()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  issuer uuid;
  proposal_asset uuid;
begin
  if new.reviewer_id <> auth.uid() or not public.has_demo_role('verifier') then
    raise exception 'Only the authenticated verifier may review a proposal';
  end if;
  select issuer_id into issuer from public.demo_assets where id = new.asset_id;
  select asset_id into proposal_asset from public.offering_proposals where id = new.proposal_id;
  if issuer is null or issuer = new.reviewer_id or proposal_asset <> new.asset_id then
    raise exception 'Review violates issuer independence or proposal scope';
  end if;
  return new;
end;
$$;
create trigger validate_offering_review_before_insert
before insert on public.offering_reviews
for each row execute function public.validate_offering_review();

create or replace function public.validate_demo_interest()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
declare
  proposal_asset uuid;
begin
  if new.investor_id <> auth.uid() or not public.has_demo_role('investor') then
    raise exception 'Only the authenticated investor may register demo interest';
  end if;
  select asset_id into proposal_asset from public.offering_proposals where id = new.proposal_id;
  if proposal_asset is null or proposal_asset <> new.asset_id or not public.offering_proposal_is_public(new.proposal_id) then
    raise exception 'Interest can be recorded only for an approved public demo proposal';
  end if;
  return new;
end;
$$;
create trigger validate_demo_interest_before_insert
before insert on public.demo_interest_requests
for each row execute function public.validate_demo_interest();

create policy "Read owned, reviewable, or approved assets" on public.demo_assets
for select to authenticated using (
  issuer_id = auth.uid() or public.has_demo_role('verifier') or public.has_demo_role('admin') or public.asset_is_public(id)
);
create policy "Issuers create their own assets" on public.demo_assets
for insert to authenticated with check (
  issuer_id = auth.uid() and public.has_demo_role('issuer')
);

create policy "Read permitted evidence metadata" on public.asset_documents
for select to authenticated using (
  exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id = auth.uid())
  or public.has_demo_role('verifier') or public.has_demo_role('admin')
  or public.asset_document_is_public(asset_id, id)
);
create policy "Issuers append evidence to their assets" on public.asset_documents
for insert to authenticated with check (
  uploader_id = auth.uid() and public.has_demo_role('issuer')
  and exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id = auth.uid())
);

create policy "Read permitted submissions" on public.asset_submissions
for select to authenticated using (
  exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id = auth.uid())
  or public.has_demo_role('verifier') or public.has_demo_role('admin') or public.asset_is_public(asset_id)
);
create policy "Issuers submit their assets" on public.asset_submissions
for insert to authenticated with check (
  issuer_id = auth.uid() and public.has_demo_role('issuer')
  and exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id = auth.uid())
);

create policy "Read relevant review history" on public.asset_reviews
for select to authenticated using (
  reviewer_id = auth.uid() or public.has_demo_role('verifier') or public.has_demo_role('admin')
  or exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id = auth.uid())
  or public.asset_is_public(asset_id)
);
create policy "Verifiers append independent evidence reviews" on public.asset_reviews
for insert to authenticated with check (
  reviewer_id = auth.uid() and public.has_demo_role('verifier')
  and exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id <> auth.uid())
  and exists (select 1 from public.asset_submissions s where s.id = submission_id and s.asset_id = asset_id)
);

create policy "Read relevant offering proposals" on public.offering_proposals
for select to authenticated using (
  issuer_id = auth.uid() or public.has_demo_role('verifier') or public.has_demo_role('admin')
  or public.offering_proposal_is_public(id)
);
create policy "Issuers append proposals for reviewed assets" on public.offering_proposals
for insert to authenticated with check (
  issuer_id = auth.uid() and public.has_demo_role('issuer')
  and exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id = auth.uid())
  and public.asset_is_public(asset_id)
);

create policy "Read relevant offering review history" on public.offering_reviews
for select to authenticated using (
  reviewer_id = auth.uid() or public.has_demo_role('verifier') or public.has_demo_role('admin')
  or public.offering_proposal_is_public(proposal_id)
  or exists (select 1 from public.offering_proposals p where p.id = proposal_id and p.issuer_id = auth.uid())
);
create policy "Verifiers append independent offering reviews" on public.offering_reviews
for insert to authenticated with check (
  reviewer_id = auth.uid() and public.has_demo_role('verifier')
  and exists (select 1 from public.demo_assets a where a.id = asset_id and a.issuer_id <> auth.uid())
  and exists (select 1 from public.offering_proposals p where p.id = proposal_id and p.asset_id = asset_id)
);

create policy "Investors read their own demo interest" on public.demo_interest_requests
for select to authenticated using (investor_id = auth.uid());
create policy "Investors register interest in approved demo proposals" on public.demo_interest_requests
for insert to authenticated with check (
  investor_id = auth.uid() and public.has_demo_role('investor')
  and public.offering_proposal_is_public(proposal_id)
);

create policy "Admins read workflow audit" on public.workflow_audit_events
for select to authenticated using (public.has_demo_role('admin'));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('asset-evidence', 'asset-evidence', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "Issuers upload their evidence" on storage.objects;
create policy "Issuers upload their evidence" on storage.objects
for insert to authenticated with check (
  bucket_id = 'asset-evidence' and public.has_demo_role('issuer')
  and (storage.foldername(name))[1] = auth.uid()::text
  and exists (
    select 1 from public.demo_assets a
    where a.id::text = (storage.foldername(storage.objects.name))[2] and a.issuer_id = auth.uid()
  )
);
drop policy if exists "Issuer verifier and admin read evidence files" on storage.objects;
create policy "Issuer verifier and admin read evidence files" on storage.objects
for select to authenticated using (
  bucket_id = 'asset-evidence' and (
    exists (
      select 1 from public.asset_documents d
      where d.storage_path = name
        and ((d.uploader_id = auth.uid()) or public.has_demo_role('verifier') or public.has_demo_role('admin'))
    )
  )
);
drop policy if exists "Remove unlinked evidence uploads" on storage.objects;
create policy "Remove unlinked evidence uploads" on storage.objects
for delete to authenticated using (
  bucket_id = 'asset-evidence' and public.has_demo_role('issuer')
  and (storage.foldername(name))[1] = auth.uid()::text
  and not exists (select 1 from public.asset_documents d where d.storage_path = name)
);

create or replace function public.record_workflow_event()
returns trigger language plpgsql security definer
set search_path = pg_catalog, public
as $$
begin
  if tg_table_name = 'demo_assets' then
    insert into public.workflow_audit_events(actor_id, actor_role, event_type, target_id, details)
    values (new.issuer_id, 'issuer', 'ASSET_CREATED', new.id, jsonb_build_object('name', new.name));
  elsif tg_table_name = 'asset_documents' then
    insert into public.workflow_audit_events(actor_id, actor_role, event_type, target_id, details)
    values (new.uploader_id, 'issuer', 'EVIDENCE_UPLOADED', new.asset_id, jsonb_build_object('documentId', new.id, 'documentType', new.document_type, 'version', new.version, 'sha256', new.sha256));
  elsif tg_table_name = 'asset_submissions' then
    insert into public.workflow_audit_events(actor_id, actor_role, event_type, target_id, details)
    values (new.issuer_id, 'issuer', 'ASSET_SUBMITTED', new.asset_id, jsonb_build_object('submissionId', new.id, 'manifestSha256', new.manifest_sha256, 'documentCount', cardinality(new.document_ids)));
  elsif tg_table_name = 'asset_reviews' then
    insert into public.workflow_audit_events(actor_id, actor_role, event_type, target_id, details)
    values (new.reviewer_id, 'verifier', 'ASSET_REVIEWED', new.asset_id, jsonb_build_object('submissionId', new.submission_id, 'decision', new.decision));
  elsif tg_table_name = 'offering_proposals' then
    insert into public.workflow_audit_events(actor_id, actor_role, event_type, target_id, details)
    values (new.issuer_id, 'issuer', 'OFFERING_PROPOSED', new.asset_id, jsonb_build_object('proposalId', new.id, 'title', new.title));
  elsif tg_table_name = 'offering_reviews' then
    insert into public.workflow_audit_events(actor_id, actor_role, event_type, target_id, details)
    values (new.reviewer_id, 'verifier', 'OFFERING_REVIEWED', new.asset_id, jsonb_build_object('proposalId', new.proposal_id, 'decision', new.decision));
  elsif tg_table_name = 'demo_interest_requests' then
    insert into public.workflow_audit_events(actor_id, actor_role, event_type, target_id, details)
    values (new.investor_id, 'investor', 'DEMO_INTEREST_RECORDED', new.asset_id, jsonb_build_object('proposalId', new.proposal_id));
  end if;
  return new;
end;
$$;
create trigger audit_demo_asset after insert on public.demo_assets for each row execute function public.record_workflow_event();
create trigger audit_asset_document after insert on public.asset_documents for each row execute function public.record_workflow_event();
create trigger audit_asset_submission after insert on public.asset_submissions for each row execute function public.record_workflow_event();
create trigger audit_asset_review after insert on public.asset_reviews for each row execute function public.record_workflow_event();
create trigger audit_offering_proposal after insert on public.offering_proposals for each row execute function public.record_workflow_event();
create trigger audit_offering_review after insert on public.offering_reviews for each row execute function public.record_workflow_event();
create trigger audit_demo_interest after insert on public.demo_interest_requests for each row execute function public.record_workflow_event();

revoke update, delete, truncate on public.demo_assets, public.asset_documents, public.asset_submissions,
  public.asset_reviews, public.offering_proposals, public.offering_reviews, public.demo_interest_requests, public.workflow_audit_events
from anon, authenticated, service_role;

grant usage, select on sequence public.workflow_audit_events_id_seq to service_role;

