-- BreakerOps ads client portal: who can see which business's numbers.
-- APPLIED to the live BreakerOps database Dec 23, 2026, on Jake's go. Do not run again.
-- One login for everyone. A customer sees only their own business. The admin (is_admin) sees every business.
-- Numbers are written only by the server (service_role). The website key cannot write anything.
begin;

create table public.ad_clients (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (char_length(business_name) between 1 and 120),
  created_at timestamptz not null default now()
);

-- Which logins belong to which business. Set up by the admin, never by the customer.
create table public.ad_client_users (
  client_id uuid not null references public.ad_clients(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (client_id, user_id)
);
create index ad_client_users_user_idx on public.ad_client_users (user_id);

-- One row per business, per day, per channel, per service.
create table public.ad_daily (
  client_id uuid not null references public.ad_clients(id) on delete cascade,
  day date not null,
  channel text not null check (channel in ('google','chatgpt','copilot')),
  service text not null default 'all' check (char_length(service) between 1 and 60),
  spend_cents integer not null default 0 check (spend_cents >= 0),
  clicks integer not null default 0 check (clicks >= 0),
  calls integer not null default 0 check (calls >= 0),
  forms integer not null default 0 check (forms >= 0),
  primary key (client_id, day, channel, service)
);

alter table public.ad_clients enable row level security;
alter table public.ad_client_users enable row level security;
alter table public.ad_daily enable row level security;
revoke all on public.ad_clients, public.ad_client_users, public.ad_daily from public, anon, authenticated;
grant select on public.ad_clients, public.ad_client_users, public.ad_daily to authenticated;
grant all on public.ad_clients, public.ad_client_users, public.ad_daily to service_role;

-- Read rules: your own business, or everything for the admin.
create policy ad_clients_read on public.ad_clients for select to authenticated
  using (coalesce(public.is_admin(), false)
     or exists (select 1 from public.ad_client_users u where u.client_id = ad_clients.id and u.user_id = auth.uid()));
create policy ad_client_users_read on public.ad_client_users for select to authenticated
  using (coalesce(public.is_admin(), false) or user_id = auth.uid());
create policy ad_daily_read on public.ad_daily for select to authenticated
  using (coalesce(public.is_admin(), false)
     or exists (select 1 from public.ad_client_users u where u.client_id = ad_daily.client_id and u.user_id = auth.uid()));

-- Admin only: every business with totals since p_from, for the all-clients view.
create function public.ad_clients_overview(p_from date default date_trunc('month', current_date)::date)
returns table (client_id uuid, business_name text, spend_cents bigint, leads bigint)
language plpgsql stable security definer set search_path to 'public' as $$
begin
  if not coalesce(public.is_admin(), false) then raise exception 'not allowed'; end if;
  return query
    select c.id, c.business_name, coalesce(sum(d.spend_cents),0)::bigint, coalesce(sum(d.calls + d.forms),0)::bigint
    from public.ad_clients c left join public.ad_daily d on d.client_id = c.id and d.day >= p_from
    group by c.id, c.business_name order by c.business_name;
end $$;
revoke all on function public.ad_clients_overview(date) from public, anon;
grant execute on function public.ad_clients_overview(date) to authenticated, service_role;

commit;
