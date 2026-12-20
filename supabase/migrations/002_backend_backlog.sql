-- BnX Saddlery — backend feature backlog migration
-- Run this once in the Supabase project's SQL Editor (Dashboard → SQL Editor → New query).
-- Safe to re-run: every statement is idempotent (IF NOT EXISTS / ON CONFLICT).

-- ── Orders: address, expected ship date, quoted price, confirmation tracking ─
alter table orders add column if not exists customer_address text;
alter table orders add column if not exists expected_ship_date date;
alter table orders add column if not exists quoted_price numeric(10, 2);
alter table orders add column if not exists confirmation_sent_at timestamptz;

-- ── Products: storefront visibility + a discount ribbon label ─────────────
alter table products add column if not exists hidden boolean not null default false;
alter table products add column if not exists discount_ribbon text;

-- ── Products: per-option price add-ons, shape {"Field": {"Option label": 25}} ─
alter table products add column if not exists variant_prices jsonb not null default '{}'::jsonb;

-- ── Newsletter signups (previously kept only in server memory) ────────────
create table if not exists newsletter_subscribers (
  id          bigint generated always as identity primary key,
  email       text not null unique,
  created_at  timestamptz default now()
);

alter table newsletter_subscribers enable row level security;
