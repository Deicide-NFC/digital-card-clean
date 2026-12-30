-- Run once in Supabase (SQL Editor) AFTER the earlier migrations. Safe to run again.
-- Adds: 8 themes, free cards, one-click publish, private edit links and spam limits.

alter table public.profiles add column if not exists google_review_url text;
alter table public.profiles drop constraint if exists profiles_design_theme_check;
alter table public.profiles add constraint profiles_design_theme_check
  check (design_theme in ('classic', 'obsidian-gold', 'royal-prestige', 'ivory-minimal', 'emerald-luxe', 'titanium', 'artisan-classic', 'sakura-pink', 'ocean-breeze', 'sunset-glow', 'midnight-neon', 'matcha', 'lavender-soft', 'mocha', 'monochrome'));

alter table public.card_orders add column if not exists is_free boolean not null default false;
alter table public.card_orders add column if not exists profile_uuid uuid references public.profiles(id) on delete set null;

-- Replace the old price / payment-status rules so free cards (price 0) are allowed.
do $$
declare c record;
begin
  for c in
    select conname from pg_constraint
    where conrelid = 'public.card_orders'::regclass and contype = 'c'
      and (pg_get_constraintdef(oid) like '%price_php%' or pg_get_constraintdef(oid) like '%payment_status%')
  loop
    execute format('alter table public.card_orders drop constraint %I', c.conname);
  end loop;
end $$;

alter table public.card_orders add constraint card_orders_price_check check (
  (is_free and price_php = 0) or
  (not is_free and ((plan = 'personal' and price_php = 99) or (plan = 'business' and price_php = 149)))
);
alter table public.card_orders add constraint card_orders_payment_status_check check (
  payment_status in ('pending', 'verified', 'rejected', 'free') and (payment_status <> 'free' or is_free)
);

-- Private "edit my card" links. Kept apart from profiles so they never reach a public page.
create table if not exists public.profile_edit_links (
  profile_uuid uuid primary key references public.profiles(id) on delete cascade,
  token text not null unique,
  created_at timestamptz not null default now()
);
alter table public.profile_edit_links enable row level security;

-- Spam protection: a small sliding-window counter.
create table if not exists public.rate_limits (
  bucket text not null,
  created_at timestamptz not null default now()
);
create index if not exists rate_limits_bucket_idx on public.rate_limits (bucket, created_at);
alter table public.rate_limits enable row level security;

create or replace function public.take_rate_limit(p_bucket text, p_max integer, p_seconds integer)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_bucket));
  delete from public.rate_limits where bucket = p_bucket and created_at < now() - make_interval(secs => p_seconds);
  if (select count(*) from public.rate_limits where bucket = p_bucket) >= p_max then
    return false;
  end if;
  insert into public.rate_limits (bucket) values (p_bucket);
  return true;
end $$;

revoke all on function public.take_rate_limit(text, integer, integer) from public, anon, authenticated;
grant execute on function public.take_rate_limit(text, integer, integer) to service_role;
