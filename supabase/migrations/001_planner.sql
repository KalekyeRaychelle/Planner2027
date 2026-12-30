create table public.app_owner (user_id uuid primary key references auth.users on delete cascade);
alter table public.app_owner enable row level security;

create function public.is_owner() returns boolean language sql stable security definer set search_path = '' as
$$ select exists (select 1 from public.app_owner where user_id = auth.uid()) $$;

create table public.planner_docs (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);
alter table public.planner_docs enable row level security;
create policy "owner only" on public.planner_docs for all to authenticated
  using (user_id = auth.uid() and public.is_owner())
  with check (user_id = auth.uid() and public.is_owner());
grant select, insert, update, delete on public.planner_docs to authenticated;

-- restore runs in one transaction: all of it applies, or none of it
create function public.restore_planner(docs jsonb, replace boolean) returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_owner() then raise exception 'not allowed'; end if;
  if replace then delete from public.planner_docs where user_id = auth.uid(); end if;
  insert into public.planner_docs (user_id, id, data)
    select auth.uid(), d->>'id', d->'data' from jsonb_array_elements(docs) d
    on conflict (user_id, id) do update set data = excluded.data, updated_at = now();
end $$;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('photos', 'photos', false, 10485760, array['image/jpeg']);
create policy "owner photos" on storage.objects for all to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.is_owner())
  with check (bucket_id = 'photos' and (storage.foldername(name))[1] = auth.uid()::text and public.is_owner());
