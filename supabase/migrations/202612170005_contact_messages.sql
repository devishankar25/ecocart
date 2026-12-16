begin;

create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  email text not null check (char_length(email) between 3 and 320),
  subject text not null check (char_length(btrim(subject)) between 2 and 160),
  message text not null check (char_length(btrim(message)) between 10 and 5000),
  status text not null default 'open' check (status in ('open', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists contact_messages_user_created_idx
  on public.contact_messages (user_id, created_at desc);
create index if not exists contact_messages_status_created_idx
  on public.contact_messages (status, created_at desc);

alter table public.contact_messages enable row level security;

drop policy if exists "Customers submit support requests" on public.contact_messages;
create policy "Customers submit support requests" on public.contact_messages
  for insert to authenticated
  with check (
    (select public.is_customer())
    and user_id = (select auth.uid())
    and status = 'open'
    and email = ((select auth.jwt()) ->> 'email')
  );

drop policy if exists "Customers view own support requests" on public.contact_messages;
create policy "Customers view own support requests" on public.contact_messages
  for select to authenticated
  using (
    (select public.is_customer())
    and user_id = (select auth.uid())
  );

drop policy if exists "Admins view support requests" on public.contact_messages;
create policy "Admins view support requests" on public.contact_messages
  for select to authenticated
  using ((select public.is_admin()));

drop policy if exists "Admins update support requests" on public.contact_messages;
create policy "Admins update support requests" on public.contact_messages
  for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

revoke all on public.contact_messages from public, anon;
grant select, insert, update on public.contact_messages to authenticated;

commit;
