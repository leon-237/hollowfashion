-- Commandes des clients connectés. Chaque client ne voit et n'écrit que ses propres lignes.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique,
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  total_minor integer not null check (total_minor >= 0),
  currency text not null default 'GBP',
  payload jsonb not null,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

create policy "orders_select_own" on public.orders
  for select to authenticated using (auth.uid() = user_id);

create policy "orders_insert_own" on public.orders
  for insert to authenticated with check (auth.uid() = user_id);

create index if not exists orders_user_id_idx on public.orders (user_id, created_at desc);
