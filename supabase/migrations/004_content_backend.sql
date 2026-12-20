-- Content backend: blog posts, reviews, site settings (top pick), order messages.
-- Run once in the Supabase SQL Editor. The API uses the service-role key, so
-- RLS stays on with no public policies. Safe to re-run.

-- ── Blog ────────────────────────────────────────────────────────────────
create table if not exists blog_posts (
  id            bigint generated always as identity primary key,
  slug          text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title         text not null,
  category      text not null default 'Craft',
  excerpt       text not null default '',
  body          text not null default '',          -- paragraphs separated by a blank line
  image         text,                              -- /images/... path (or a built-in image key)
  author        text not null default 'BnX Workshop',
  read_time     text,
  published     boolean not null default false,
  published_at  timestamptz,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create index if not exists blog_posts_published_idx on blog_posts (published, published_at desc);

-- ── Reviews (website submissions + reviews copied from Facebook) ───────
create table if not exists reviews (
  id          bigint generated always as identity primary key,
  name        text not null check (char_length(name) between 1 and 80),
  location    text,
  product     text,
  quote       text not null check (char_length(quote) between 5 and 1500),
  rating      integer not null default 5 check (rating between 1 and 5),
  source      text not null default 'website' check (source in ('website', 'facebook')),
  source_url  text,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at  timestamptz default now()
);

create index if not exists reviews_status_idx on reviews (status, created_at desc);

-- ── Site settings (key/value) — e.g. the homepage "top pick of the week" ──
create table if not exists site_settings (
  key         text primary key,
  value       jsonb not null,
  updated_at  timestamptz default now()
);

-- ── Order messages (conversation history between workshop and customer) ──
create table if not exists order_messages (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders(id) on delete cascade,
  sender      text not null check (sender in ('admin', 'customer')),
  body        text not null check (char_length(body) between 1 and 2000),
  emailed_at  timestamptz,
  created_at  timestamptz default now()
);

create index if not exists order_messages_order_idx on order_messages (order_id, created_at);

alter table blog_posts     enable row level security;
alter table reviews        enable row level security;
alter table site_settings  enable row level security;
alter table order_messages enable row level security;
