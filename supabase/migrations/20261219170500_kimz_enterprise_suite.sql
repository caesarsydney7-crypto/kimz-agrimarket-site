-- KIMZ Enterprise Suite schema and access policies.
-- All public tables use RLS. Staff role labels do not grant admin privileges.
create table if not exists public.kimz_staff_roles (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 role_key text not null check (role_key in ('operations_manager','logistics_manager','finance_viewer','support_manager','quality_manager','warehouse_manager')),
 is_active boolean not null default true, assigned_by uuid not null references auth.users(id),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(user_id,role_key)
);
create table if not exists public.kimz_admin_audit_log (
 id bigint generated always as identity primary key, actor_id uuid references auth.users(id) on delete set null,
 action text not null, table_name text not null, record_id text, old_data jsonb, new_data jsonb, created_at timestamptz not null default now()
);
create table if not exists public.warehouse_locations (
 id uuid primary key default gen_random_uuid(), name text not null, district text not null, address text,
 contact_name text, contact_phone text, capacity numeric(14,2) not null default 0 check(capacity>=0),
 capacity_unit text not null default 'tonnes', storage_type text not null default 'general',
 status text not null default 'pending' check(status in ('pending','active','suspended')),
 created_by uuid not null references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.warehouse_inventory (
 id uuid primary key default gen_random_uuid(), warehouse_id uuid not null references public.warehouse_locations(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null, commodity text not null, quantity numeric(14,2) not null default 0 check(quantity>=0),
 unit text not null, batch_reference text, status text not null default 'stored' check(status in ('stored','reserved','dispatched','spoiled')),
 received_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.business_accounts (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade,
 business_name text not null, business_type text not null check(business_type in ('hotel','restaurant','school','supermarket','processor','retailer','institution','other')),
 contact_name text, contact_phone text, district text not null, status text not null default 'pending' check(status in ('pending','approved','suspended')),
 credit_terms_days integer not null default 0 check(credit_terms_days between 0 and 30),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.business_purchase_orders (
 id uuid primary key default gen_random_uuid(), business_account_id uuid not null references public.business_accounts(id) on delete cascade,
 customer_id uuid not null references auth.users(id) on delete cascade, reference_code text not null unique, commodity text not null,
 quantity numeric(14,2) not null check(quantity>0), unit text not null, target_price numeric(14,2) check(target_price is null or target_price>=0),
 required_by date, delivery_district text not null, notes text,
 status text not null default 'submitted' check(status in ('submitted','reviewing','quoted','accepted','fulfilled','cancelled')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.auction_listings (
 id uuid primary key default gen_random_uuid(), seller_id uuid not null references auth.users(id) on delete cascade,
 product_id uuid references public.products(id) on delete set null, commodity text not null, quantity numeric(14,2) not null check(quantity>0),
 unit text not null, starting_price numeric(14,2) not null check(starting_price>0), reserve_price numeric(14,2) check(reserve_price is null or reserve_price>=starting_price),
 starts_at timestamptz not null default now(), ends_at timestamptz not null,
 status text not null default 'scheduled' check(status in ('scheduled','live','under_review','awarded','cancelled','closed')),
 winning_bid_id uuid, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), check(ends_at>starts_at)
);
create table if not exists public.auction_bids (
 id uuid primary key default gen_random_uuid(), auction_id uuid not null references public.auction_listings(id) on delete cascade,
 bidder_id uuid not null references auth.users(id) on delete cascade, bid_amount numeric(14,2) not null check(bid_amount>0),
 quantity numeric(14,2) not null check(quantity>0), status text not null default 'submitted' check(status in ('submitted','withdrawn','accepted','rejected')),
 created_at timestamptz not null default now()
);
create table if not exists public.kimz_disputes (
 id uuid primary key default gen_random_uuid(), opened_by uuid not null references auth.users(id) on delete cascade,
 order_id uuid references public.orders(id) on delete set null, category text not null check(category in ('delivery','quality','payment','quantity','conduct','other')),
 subject text not null, description text not null, evidence_reference text,
 status text not null default 'open' check(status in ('open','investigating','awaiting_response','resolved','rejected','closed')),
 priority text not null default 'normal' check(priority in ('low','normal','high','urgent')),
 resolution text, assigned_to uuid references auth.users(id) on delete set null,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.kimz_staff_roles enable row level security;
alter table public.kimz_admin_audit_log enable row level security;
alter table public.warehouse_locations enable row level security;
alter table public.warehouse_inventory enable row level security;
alter table public.business_accounts enable row level security;
alter table public.business_purchase_orders enable row level security;
alter table public.auction_listings enable row level security;
alter table public.auction_bids enable row level security;
alter table public.kimz_disputes enable row level security;

drop policy if exists kimz_staff_roles_admin_all on public.kimz_staff_roles;
create policy kimz_staff_roles_admin_all on public.kimz_staff_roles for all to authenticated using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()) and assigned_by=(select auth.uid()));
drop policy if exists kimz_audit_admin_read on public.kimz_admin_audit_log;
create policy kimz_audit_admin_read on public.kimz_admin_audit_log for select to authenticated using((select private.is_kimz_admin()));
drop policy if exists warehouse_admin_all on public.warehouse_locations;
create policy warehouse_admin_all on public.warehouse_locations for all to authenticated using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()) and created_by=(select auth.uid()));
drop policy if exists warehouse_active_read on public.warehouse_locations;
create policy warehouse_active_read on public.warehouse_locations for select to authenticated using(status='active');
drop policy if exists warehouse_inventory_admin_all on public.warehouse_inventory;
create policy warehouse_inventory_admin_all on public.warehouse_inventory for all to authenticated using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()));
drop policy if exists business_accounts_owner_read on public.business_accounts;
create policy business_accounts_owner_read on public.business_accounts for select to authenticated using(user_id=(select auth.uid()) or (select private.is_kimz_admin()));
drop policy if exists business_accounts_owner_insert on public.business_accounts;
create policy business_accounts_owner_insert on public.business_accounts for insert to authenticated with check(user_id=(select auth.uid()) and status='pending' and credit_terms_days=0);
drop policy if exists business_accounts_admin_insert on public.business_accounts;
create policy business_accounts_admin_insert on public.business_accounts for insert to authenticated with check((select private.is_kimz_admin()));
drop policy if exists business_accounts_admin_update on public.business_accounts;
create policy business_accounts_admin_update on public.business_accounts for update to authenticated using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()));
drop policy if exists business_po_owner_read on public.business_purchase_orders;
create policy business_po_owner_read on public.business_purchase_orders for select to authenticated using(customer_id=(select auth.uid()) or (select private.is_kimz_admin()));
drop policy if exists business_po_owner_insert on public.business_purchase_orders;
create policy business_po_owner_insert on public.business_purchase_orders for insert to authenticated with check(customer_id=(select auth.uid()) and exists(select 1 from public.business_accounts a where a.id=business_account_id and a.user_id=(select auth.uid()) and a.status='approved') and status='submitted');
drop policy if exists business_po_admin_insert on public.business_purchase_orders;
create policy business_po_admin_insert on public.business_purchase_orders for insert to authenticated with check((select private.is_kimz_admin()));
drop policy if exists business_po_admin_update on public.business_purchase_orders;
create policy business_po_admin_update on public.business_purchase_orders for update to authenticated using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()));
drop policy if exists auction_live_read on public.auction_listings;
create policy auction_live_read on public.auction_listings for select to authenticated using(status in ('scheduled','live','under_review','awarded','closed') or seller_id=(select auth.uid()) or (select private.is_kimz_admin()));
drop policy if exists auction_farmer_insert on public.auction_listings;
create policy auction_farmer_insert on public.auction_listings for insert to authenticated with check(seller_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='farmer') and status='scheduled');
drop policy if exists auction_admin_insert on public.auction_listings;
create policy auction_admin_insert on public.auction_listings for insert to authenticated with check((select private.is_kimz_admin()));
drop policy if exists auction_seller_update on public.auction_listings;
create policy auction_seller_update on public.auction_listings for update to authenticated using(seller_id=(select auth.uid()) or (select private.is_kimz_admin())) with check(seller_id=(select auth.uid()) or (select private.is_kimz_admin()));
drop policy if exists auction_bid_read on public.auction_bids;
create policy auction_bid_read on public.auction_bids for select to authenticated using(bidder_id=(select auth.uid()) or exists(select 1 from public.auction_listings a where a.id=auction_id and a.seller_id=(select auth.uid())) or (select private.is_kimz_admin()));
drop policy if exists auction_bid_insert on public.auction_bids;
create policy auction_bid_insert on public.auction_bids for insert to authenticated with check(bidder_id=(select auth.uid()) and exists(select 1 from public.auction_listings a where a.id=auction_id and a.status='live' and now() between a.starts_at and a.ends_at and a.seller_id<>(select auth.uid()) and bid_amount>=a.starting_price));
drop policy if exists auction_bid_admin_update on public.auction_bids;
create policy auction_bid_admin_update on public.auction_bids for update to authenticated using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()));
drop policy if exists disputes_owner_read on public.kimz_disputes;
create policy disputes_owner_read on public.kimz_disputes for select to authenticated using(opened_by=(select auth.uid()) or (select private.is_kimz_admin()));
drop policy if exists disputes_owner_insert on public.kimz_disputes;
create policy disputes_owner_insert on public.kimz_disputes for insert to authenticated with check(opened_by=(select auth.uid()) and status='open' and priority='normal' and assigned_to is null and resolution is null);
drop policy if exists disputes_admin_insert on public.kimz_disputes;
create policy disputes_admin_insert on public.kimz_disputes for insert to authenticated with check((select private.is_kimz_admin()));
drop policy if exists disputes_admin_update on public.kimz_disputes;
create policy disputes_admin_update on public.kimz_disputes for update to authenticated using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()));

create index if not exists kimz_staff_roles_user_idx on public.kimz_staff_roles(user_id);
create index if not exists warehouse_inventory_warehouse_idx on public.warehouse_inventory(warehouse_id);
create index if not exists business_accounts_user_idx on public.business_accounts(user_id);
create index if not exists business_po_account_idx on public.business_purchase_orders(business_account_id,created_at desc);
create index if not exists auction_listings_status_ends_idx on public.auction_listings(status,ends_at);
create index if not exists auction_bids_auction_idx on public.auction_bids(auction_id,bid_amount desc);
create index if not exists kimz_disputes_status_idx on public.kimz_disputes(status,priority,created_at desc);

create or replace function private.capture_kimz_enterprise_audit() returns trigger language plpgsql security definer set search_path='' as $$
declare old_json jsonb; new_json jsonb; rid text;
begin
 if tg_op<>'INSERT' then old_json:=to_jsonb(old); rid:=old_json->>'id'; end if;
 if tg_op<>'DELETE' then new_json:=to_jsonb(new); rid:=coalesce(new_json->>'id',rid); end if;
 insert into public.kimz_admin_audit_log(actor_id,action,table_name,record_id,old_data,new_data)
 values(auth.uid(),tg_op,tg_table_name,rid,old_json,new_json);
 if tg_op='DELETE' then return old; else return new; end if;
end; $$;
do $$ declare t text; begin
 foreach t in array array['kimz_staff_roles','warehouse_locations','warehouse_inventory','business_accounts','business_purchase_orders','auction_listings','auction_bids','kimz_disputes'] loop
 execute format('drop trigger if exists kimz_enterprise_audit on public.%I',t);
 execute format('create trigger kimz_enterprise_audit after insert or update or delete on public.%I for each row execute function private.capture_kimz_enterprise_audit()',t);
 end loop; end $$;
grant select,insert,update,delete on public.kimz_staff_roles,public.warehouse_locations,public.warehouse_inventory,public.business_accounts,public.business_purchase_orders,public.auction_listings,public.auction_bids,public.kimz_disputes to authenticated;
grant select on public.kimz_admin_audit_log to authenticated;

-- Validate each bid against the current leading bid while locking the auction row.
create or replace function private.validate_kimz_auction_bid()
returns trigger language plpgsql security definer set search_path='' as $$
declare a record; high_bid numeric;
begin
 select id,seller_id,quantity,starting_price,status,starts_at,ends_at into a
 from public.auction_listings where id=new.auction_id for update;
 if not found then raise exception 'Auction not found'; end if;
 if a.seller_id=new.bidder_id then raise exception 'A seller cannot bid on their own auction'; end if;
 if a.status<>'live' or now()<a.starts_at or now()>a.ends_at then raise exception 'Auction is not accepting bids'; end if;
 if new.quantity>a.quantity then raise exception 'Bid quantity exceeds the auction lot quantity'; end if;
 select max(bid_amount) into high_bid from public.auction_bids where auction_id=new.auction_id and status='submitted';
 if high_bid is null then
  if new.bid_amount<a.starting_price then raise exception 'Bid is below the starting price'; end if;
 else
  if new.bid_amount<=high_bid then raise exception 'A new bid must exceed the current highest submitted bid'; end if;
 end if;
 return new;
end; $$;
drop trigger if exists validate_kimz_auction_bid on public.auction_bids;
create trigger validate_kimz_auction_bid before insert on public.auction_bids for each row execute function private.validate_kimz_auction_bid();

-- Consolidate insert policies to keep each access path simple and avoid permissive-policy overhead.
drop policy if exists business_accounts_admin_insert on public.business_accounts;
drop policy if exists business_accounts_owner_insert on public.business_accounts;
create policy business_accounts_insert on public.business_accounts for insert to authenticated
with check (((user_id=(select auth.uid())) and status='pending' and credit_terms_days=0) or (select private.is_kimz_admin()));
drop policy if exists business_po_admin_insert on public.business_purchase_orders;
drop policy if exists business_po_owner_insert on public.business_purchase_orders;
create policy business_po_insert on public.business_purchase_orders for insert to authenticated
with check (((customer_id=(select auth.uid())) and exists(select 1 from public.business_accounts a where a.id=business_account_id and a.user_id=(select auth.uid()) and a.status='approved') and status='submitted') or (select private.is_kimz_admin()));
drop policy if exists auction_admin_insert on public.auction_listings;
drop policy if exists auction_farmer_insert on public.auction_listings;
create policy auction_listing_insert on public.auction_listings for insert to authenticated
with check (((seller_id=(select auth.uid())) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='farmer') and status='scheduled') or (select private.is_kimz_admin()));
drop policy if exists disputes_admin_insert on public.kimz_disputes;
drop policy if exists disputes_owner_insert on public.kimz_disputes;
create policy disputes_insert on public.kimz_disputes for insert to authenticated
with check (((opened_by=(select auth.uid())) and status='open' and priority='normal' and assigned_to is null and resolution is null) or (select private.is_kimz_admin()));

create index if not exists kimz_audit_actor_idx on public.kimz_admin_audit_log(actor_id,created_at desc);
create index if not exists kimz_staff_assigned_by_idx on public.kimz_staff_roles(assigned_by);
create index if not exists warehouse_created_by_idx on public.warehouse_locations(created_by);
create index if not exists warehouse_inventory_product_idx on public.warehouse_inventory(product_id);
create index if not exists business_po_customer_idx on public.business_purchase_orders(customer_id,created_at desc);
create index if not exists auction_seller_idx on public.auction_listings(seller_id);
create index if not exists auction_product_idx on public.auction_listings(product_id);
create index if not exists auction_bidder_idx on public.auction_bids(bidder_id);
create index if not exists kimz_disputes_opener_idx on public.kimz_disputes(opened_by,created_at desc);
create index if not exists kimz_disputes_order_idx on public.kimz_disputes(order_id);
create index if not exists kimz_disputes_assignee_idx on public.kimz_disputes(assigned_to);

-- Separate warehouse read/write permissions while keeping one read policy.
drop policy if exists warehouse_admin_all on public.warehouse_locations;
drop policy if exists warehouse_active_read on public.warehouse_locations;
create policy warehouse_locations_read on public.warehouse_locations for select to authenticated
using(status='active' or (select private.is_kimz_admin()));
create policy warehouse_locations_insert on public.warehouse_locations for insert to authenticated
with check((select private.is_kimz_admin()) and created_by=(select auth.uid()));
create policy warehouse_locations_update on public.warehouse_locations for update to authenticated
using((select private.is_kimz_admin())) with check((select private.is_kimz_admin()));
create policy warehouse_locations_delete on public.warehouse_locations for delete to authenticated
using((select private.is_kimz_admin()));

-- Accepting a bid awards the lot atomically at the database trigger level.
create or replace function private.finalize_kimz_auction_award()
returns trigger language plpgsql security definer set search_path='' as $$
declare a record;
begin
 if new.status='accepted' and old.status is distinct from new.status then
  select status,reserve_price into a from public.auction_listings where id=new.auction_id for update;
  if not found then raise exception 'Auction not found'; end if;
  if a.status not in ('live','under_review') then raise exception 'This auction is not available for award'; end if;
  if a.reserve_price is not null and new.bid_amount<a.reserve_price then raise exception 'Bid does not meet the reserve price'; end if;
  if exists(select 1 from public.auction_bids b where b.auction_id=new.auction_id and b.id<>new.id and b.status='accepted') then raise exception 'This auction already has an accepted bid'; end if;
  update public.auction_listings set status='awarded',winning_bid_id=new.id,updated_at=now() where id=new.auction_id;
 end if;
 return new;
end; $$;
drop trigger if exists finalize_kimz_auction_award on public.auction_bids;
create trigger finalize_kimz_auction_award before update of status on public.auction_bids for each row execute function private.finalize_kimz_auction_award();

-- Keep these private workflows unavailable to anonymous users at the SQL privilege layer.
revoke all on public.kimz_staff_roles,public.kimz_admin_audit_log,public.warehouse_locations,public.warehouse_inventory,public.business_accounts,public.business_purchase_orders,public.auction_listings,public.auction_bids,public.kimz_disputes from anon,public;
grant select,insert,update,delete on public.kimz_staff_roles,public.warehouse_locations,public.warehouse_inventory,public.business_accounts,public.business_purchase_orders,public.auction_listings,public.auction_bids,public.kimz_disputes to authenticated;
grant select on public.kimz_admin_audit_log to authenticated;
revoke all on function private.capture_kimz_enterprise_audit() from public,anon,authenticated;
revoke all on function private.validate_kimz_auction_bid() from public,anon,authenticated;
revoke all on function private.finalize_kimz_auction_award() from public,anon,authenticated;
