-- Supabase > SQL Editor'da bir marta ishga tushiring.
create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  name text check (char_length(name) <= 80),
  interests text[] not null default '{}'
);
create table public.saved (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  article_id text not null check (char_length(article_id) <= 32),
  data jsonb not null check (pg_column_size(data) < 8000),
  created_at timestamptz not null default now(),
  primary key (user_id, article_id)
);
create table public.subscribers (
  email text primary key check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  created_at timestamptz not null default now()
);
create table public.views (
  article_id text primary key check (article_id ~ '^[0-9a-f]{16}$'),
  count bigint not null default 0
);
alter table public.profiles enable row level security;
alter table public.saved enable row level security;
alter table public.subscribers enable row level security;
alter table public.views enable row level security;
create policy own_profile on public.profiles for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy own_saved on public.saved for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy subscribe on public.subscribers for insert with check (true); -- o'qib bo'lmaydi
create policy read_views on public.views for select using (true);
create function public.add_view(aid text) returns void language sql security definer set search_path = public as
$$ insert into views values (aid, 1) on conflict (article_id) do update set count = views.count + 1 $$;
