-- People who fill in the contact form on breakerops.com/ads.
-- Written only by the ad-lead edge function. The website key cannot read or write it.
-- NOT APPLIED until Jake says go.
create table public.ad_leads (
  id uuid primary key,
  name text not null check (char_length(name) between 1 and 120),
  phone text check (char_length(phone) <= 40),
  email text check (char_length(email) <= 254),
  ads_on text[] not null check (cardinality(ads_on) between 1 and 3),
  alerted_at timestamptz,
  created_at timestamptz not null default now(),
  check (num_nonnulls(phone, email) = 1)
);
create index ad_leads_created_at_idx on public.ad_leads (created_at desc);
alter table public.ad_leads enable row level security;
revoke all on public.ad_leads from public, anon, authenticated;
grant select, insert, update on public.ad_leads to service_role;
