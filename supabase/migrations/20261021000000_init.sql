-- Quotient: settings, clients, quotes and invoices, one set per signed-in user.
-- Every table is protected by row-level security, so a user can only read and write their own rows.

-- Keeps updated_at current on every update.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Who the user is, how they get paid, and their pricing settings. One row per user.
create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  kra_pin text not null default '',
  payment_details text not null default '',
  invoice_prefix text not null default 'INV-',
  next_invoice_number integer not null default 1 check (next_invoice_number > 0),
  quote_prefix text not null default 'QUO-',
  next_quote_number integer not null default 1 check (next_quote_number > 0),
  -- Home currency, level, hourly rate, buffer and multipliers (lib/pricing/types.ts PricingSettings).
  -- Empty means "use the app defaults".
  pricing jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  email text not null default '',
  address text not null default '',
  type text not null default 'local' check (type in ('local', 'corporate', 'international')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Lets documents reference (id, user_id), so a document can never point at another user's client.
  unique (id, user_id)
);

create index clients_user_id_idx on public.clients (user_id, name);

-- Quotes and invoices share one shape; kind tells them apart.
create table public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('quote', 'invoice')),
  status text not null default 'draft' check (status in ('draft', 'sent', 'accepted', 'paid', 'void')),
  number text not null,
  client_id uuid,
  -- The client exactly as printed on this document, so editing a saved client never rewrites old invoices.
  client jsonb not null default '{}'::jsonb,
  -- The quote an invoice was made from.
  quote_id uuid,
  issue_date date not null default current_date,
  due_date date,
  currency char(3) not null default 'KES',
  -- Units of document currency per 1 unit of home currency.
  fx_rate numeric not null default 1 check (fx_rate >= 0),
  -- Work, fixed and cost lines (lib/pricing/types.ts LineItem[]). Prices are worked out by the app.
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  discount_pct numeric not null default 0,
  tax_pct numeric not null default 0,
  tax_label text not null default 'VAT',
  deposit_pct numeric not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (client_id, user_id) references public.clients (id, user_id) on delete set null (client_id),
  foreign key (quote_id, user_id) references public.documents (id, user_id) on delete set null (quote_id)
);

create index documents_user_id_idx on public.documents (user_id, kind, created_at desc);

create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger clients_updated_at before update on public.clients
  for each row execute function public.set_updated_at();
create trigger documents_updated_at before update on public.documents
  for each row execute function public.set_updated_at();

-- Give every new account a profile row, prefilled with their sign-up email.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, email) values (new.id, coalesce(new.email, ''))
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row-level security: each user sees and changes only their own rows.
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.documents enable row level security;

create policy "Own profile: read" on public.profiles for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own profile: create" on public.profiles for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own profile: update" on public.profiles for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Own clients: read" on public.clients for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own clients: create" on public.clients for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own clients: update" on public.clients for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own clients: delete" on public.clients for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Own documents: read" on public.documents for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Own documents: create" on public.documents for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Own documents: update" on public.documents for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Own documents: delete" on public.documents for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Signed-out visitors get nothing, even before RLS is consulted.
revoke all on public.profiles, public.clients, public.documents from anon;
