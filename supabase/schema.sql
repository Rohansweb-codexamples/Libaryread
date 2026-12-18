-- BookNest database setup
-- Run once in Supabase SQL Editor.

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  author text,
  isbn text,
  genre text,
  status text not null default 'want',
  cover text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists books_user_id_idx
  on public.books (user_id);

create index if not exists books_user_status_idx
  on public.books (user_id, status);

alter table public.books enable row level security;

drop policy if exists booknest_select_own on public.books;
create policy booknest_select_own
  on public.books for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists booknest_insert_own on public.books;
create policy booknest_insert_own
  on public.books for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists booknest_update_own on public.books;
create policy booknest_update_own
  on public.books for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists booknest_delete_own on public.books;
create policy booknest_delete_own
  on public.books for delete
  to authenticated
  using ((select auth.uid()) = user_id);
