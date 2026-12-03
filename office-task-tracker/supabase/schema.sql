-- Office Task Tracker: run this once in Supabase (SQL Editor > New query > paste > Run).

create table if not exists public.repeats (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 200),
  urgent boolean not null default false,
  freq text not null check (freq in ('daily', 'weekdays', 'weekly', 'monthly')),
  start_date date not null,
  last_made date,
  added_by text not null default 'assistant',
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 200),
  due_date date not null,
  urgent boolean not null default false,
  done boolean not null default false,
  done_on date,
  added_by text not null default 'assistant',
  repeat_id uuid references public.repeats (id) on delete set null,
  repeat_label text,
  created_at timestamptz not null default now(),
  unique (repeat_id, due_date)
);

create index if not exists tasks_done_idx on public.tasks (done, done_on);

alter table public.tasks enable row level security;
alter table public.repeats enable row level security;

-- The app signs in with the project's public (anon) key, so these policies let it read and write.
-- Keep the project URL and key private: anyone who has them can edit the list.
drop policy if exists "office app access" on public.tasks;
create policy "office app access" on public.tasks for all to anon using (true) with check (true);

drop policy if exists "office app access" on public.repeats;
create policy "office app access" on public.repeats for all to anon using (true) with check (true);
