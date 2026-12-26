-- BnX Saddlery — admin panel schema
-- Run this once in the Supabase project's SQL Editor (Dashboard → SQL Editor → New query).

create extension if not exists pgcrypto;

-- ── Products ────────────────────────────────────────────────────────────
create table if not exists products (
  sku               text primary key,
  name              text not null,
  type              text not null check (type in ('saddle', 'tack')),
  discipline        text,
  category          text,
  family            text,
  price             numeric(10, 2) not null,
  stock_status      text not null check (stock_status in ('made-to-order', 'ships-now')),
  lead_time         text,
  quick_spec        text,
  photo_label       text,
  photo_src         text,
  gallery_labels    jsonb default '[]'::jsonb,
  gallery_images    jsonb default '[]'::jsonb,
  builder_plate     jsonb default '{}'::jsonb,
  variants          jsonb default '{}'::jsonb,
  default_variants  jsonb default '{}'::jsonb,
  variant_prices    jsonb not null default '{}'::jsonb,
  popular           boolean default false,
  hidden            boolean not null default false,
  discount_ribbon   text,
  created_at        timestamptz default now(),
  updated_at        timestamptz default now()
);

-- ── Orders (one row per custom saddle build) ───────────────────────────
create sequence if not exists order_number_seq start 1;

create table if not exists orders (
  id              uuid primary key default gen_random_uuid(),
  order_number    text not null unique default ('BX-' || to_char(now(), 'YY') || '-' || lpad(nextval('order_number_seq')::text, 5, '0')),
  customer_name   text not null,
  customer_email  text not null,
  phone           text,
  discipline      text,
  sku             text references products(sku) on delete set null,
  brief           text,
  status          text not null default 'received',
  tracking_id     text,
  carrier         text,
  customer_address      text,
  expected_ship_date    date,
  quoted_price          numeric(10, 2),
  confirmation_sent_at  timestamptz,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

-- ── Stage history (one row per status change, drives the customer emails) ─
create table if not exists order_stage_events (
  id          bigint generated always as identity primary key,
  order_id    uuid not null references orders(id) on delete cascade,
  stage       text not null,
  note        text,
  photo_url   text,
  emailed_at  timestamptz,
  created_at  timestamptz default now()
);

create index if not exists order_stage_events_order_id_idx on order_stage_events (order_id);
create index if not exists orders_status_idx on orders (status);
create index if not exists orders_customer_email_idx on orders (customer_email);

-- ── Newsletter signups ──────────────────────────────────────────────────
create table if not exists newsletter_subscribers (
  id          bigint generated always as identity primary key,
  email       text not null unique,
  created_at  timestamptz default now()
);

-- ── Lock everything down. The server talks to Supabase with the service_role
--    key, which bypasses RLS by design — these tables should never be
--    readable/writable by the public anon key.
alter table products enable row level security;
alter table orders enable row level security;
alter table order_stage_events enable row level security;
alter table newsletter_subscribers enable row level security;
