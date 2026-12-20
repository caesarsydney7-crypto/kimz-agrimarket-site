-- KIMZ Enterprise Expansion: contracts, forecasting, supplier scorecards,
-- warehouse batch control and insurance referrals.
-- Existing exchange, business procurement, routes, risk monitoring and API tables are reused.
create table if not exists public.kimz_supply_contracts (
 id uuid primary key default gen_random_uuid(),
 contract_reference text not null unique,
 tender_id uuid references public.kimz_procurement_tenders(id) on delete set null,
 buyer_id uuid not null references auth.users(id),
 supplier_id uuid not null references auth.users(id),
 commodity text not null,
 quantity numeric not null check(quantity>0),
 unit text not null,
 unit_price numeric not null check(unit_price>=0),
 total_value numeric generated always as (quantity*unit_price) stored,
 currency text not null default 'UGX',
 delivery_district text not null,
 delivery_start date,
 delivery_deadline date,
 quality_specification text,
 payment_terms text,
 status text not null default 'draft' check(status in ('draft','proposed','accepted','active','fulfilled','disputed','cancelled')),
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(buyer_id<>supplier_id),
 check(delivery_deadline is null or delivery_start is null or delivery_deadline>=delivery_start)
);
create index if not exists kimz_supply_contracts_buyer_idx on public.kimz_supply_contracts(buyer_id,created_at desc);
create index if not exists kimz_supply_contracts_supplier_idx on public.kimz_supply_contracts(supplier_id,created_at desc);
create table if not exists public.kimz_contract_milestones (
 id uuid primary key default gen_random_uuid(),
 contract_id uuid not null references public.kimz_supply_contracts(id) on delete cascade,
 milestone_name text not null,
 due_date date,
 completed_at timestamptz,
 status text not null default 'pending' check(status in ('pending','in_progress','completed','delayed','waived')),
 notes text,
 created_at timestamptz not null default now()
);
create index if not exists kimz_contract_milestones_contract_idx on public.kimz_contract_milestones(contract_id,due_date);
create table if not exists public.kimz_market_forecasts (
 id uuid primary key default gen_random_uuid(),
 commodity text not null,
 district text,
 period_start date not null,
 period_end date not null,
 predicted_demand numeric check(predicted_demand is null or predicted_demand>=0),
 predicted_supply numeric check(predicted_supply is null or predicted_supply>=0),
 predicted_price numeric check(predicted_price is null or predicted_price>=0),
 currency text not null default 'UGX',
 unit text not null default 'kg',
 confidence_percent integer check(confidence_percent between 0 and 100),
 methodology text not null default 'admin_assessed',
 data_sources text,
 assumptions text,
 limitations text,
 status text not null default 'draft' check(status in ('draft','published','archived')),
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 check(period_end>=period_start)
);
create index if not exists kimz_market_forecasts_lookup_idx on public.kimz_market_forecasts(status,commodity,district,period_start);
create table if not exists public.kimz_supplier_scorecards (
 id uuid primary key default gen_random_uuid(),
 supplier_id uuid not null references auth.users(id),
 supplier_role text not null default 'farmer' check(supplier_role in ('farmer','transporter')),
 review_period_start date not null,
 review_period_end date not null,
 completed_deliveries integer not null default 0 check(completed_deliveries>=0),
 on_time_deliveries integer not null default 0 check(on_time_deliveries>=0),
 quality_passes integer not null default 0 check(quality_passes>=0),
 dispute_count integer not null default 0 check(dispute_count>=0),
 score integer not null check(score between 0 and 100),
 score_band text not null check(score_band in ('excellent','good','watch','under_review')),
 evidence_summary text,
 methodology text not null default 'admin_reviewed_platform_metrics',
 reviewed_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 check(review_period_end>=review_period_start),
 check(on_time_deliveries<=completed_deliveries)
);
create index if not exists kimz_supplier_scorecards_supplier_idx on public.kimz_supplier_scorecards(supplier_id,created_at desc);
create table if not exists public.kimz_warehouse_batches (
 id uuid primary key default gen_random_uuid(),
 warehouse_id uuid not null references public.warehouse_locations(id),
 inventory_id uuid references public.warehouse_inventory(id) on delete set null,
 product_id uuid references public.products(id) on delete set null,
 batch_reference text not null unique,
 commodity text not null,
 quantity_received numeric not null check(quantity_received>0),
 quantity_remaining numeric not null check(quantity_remaining>=0),
 unit text not null,
 received_at timestamptz not null default now(),
 expiry_date date,
 condition_status text not null default 'good' check(condition_status in ('good','watch','damaged','quarantined','spoiled')),
 batch_status text not null default 'available' check(batch_status in ('available','reserved','depleted','quarantined','expired')),
 notes text,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),
 check(quantity_remaining<=quantity_received)
);
create index if not exists kimz_warehouse_batches_warehouse_idx on public.kimz_warehouse_batches(warehouse_id,batch_status,expiry_date);
create table if not exists public.kimz_warehouse_movements (
 id uuid primary key default gen_random_uuid(),
 batch_id uuid not null references public.kimz_warehouse_batches(id),
 movement_type text not null check(movement_type in ('receipt','dispatch','adjustment_in','adjustment_out','spoilage','transfer_out','transfer_in')),
 quantity_delta numeric not null check(quantity_delta<>0),
 reference_code text,
 notes text,
 created_by uuid references auth.users(id),
 created_at timestamptz not null default now()
);
create index if not exists kimz_warehouse_movements_batch_idx on public.kimz_warehouse_movements(batch_id,created_at desc);
create or replace function public.kimz_apply_warehouse_movement()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_new numeric;
begin
 update public.kimz_warehouse_batches
 set quantity_remaining=quantity_remaining+new.quantity_delta,
     batch_status=case
       when quantity_remaining+new.quantity_delta<=0 then 'depleted'
       when expiry_date is not null and expiry_date<current_date then 'expired'
       else batch_status end
 where id=new.batch_id
 returning quantity_remaining into v_new;
 if not found then raise exception 'Warehouse batch not found'; end if;
 if v_new<0 then raise exception 'Movement exceeds remaining batch quantity'; end if;
 return new;
end $$;
revoke all on function public.kimz_apply_warehouse_movement() from public,anon,authenticated;
drop trigger if exists kimz_warehouse_movement_apply on public.kimz_warehouse_movements;
create trigger kimz_warehouse_movement_apply before insert on public.kimz_warehouse_movements
for each row execute function public.kimz_apply_warehouse_movement();
create table if not exists public.kimz_insurance_referrals (
 id uuid primary key default gen_random_uuid(),
 farmer_id uuid not null references auth.users(id),
 insurer_name text not null,
 insurer_contact text,
 product_type text not null default 'crop',
 commodity text,
 insured_district text,
 estimated_insured_value numeric check(estimated_insured_value is null or estimated_insured_value>=0),
 currency text not null default 'UGX',
 policy_reference text,
 cover_start date,
 cover_end date,
 referral_status text not null default 'submitted' check(referral_status in ('submitted','referred','quoted','accepted','declined','withdrawn')),
 claim_reference text,
 claim_status text not null default 'not_filed' check(claim_status in ('not_filed','submitted','under_review','approved','rejected','settled')),
 admin_notes text,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 check(cover_end is null or cover_start is null or cover_end>=cover_start)
);
create index if not exists kimz_insurance_referrals_farmer_idx on public.kimz_insurance_referrals(farmer_id,created_at desc);

alter table public.kimz_supply_contracts enable row level security;
alter table public.kimz_contract_milestones enable row level security;
alter table public.kimz_market_forecasts enable row level security;
alter table public.kimz_supplier_scorecards enable row level security;
alter table public.kimz_warehouse_batches enable row level security;
alter table public.kimz_warehouse_movements enable row level security;
alter table public.kimz_insurance_referrals enable row level security;

do $$
declare t text;
begin
 foreach t in array array['kimz_supply_contracts','kimz_contract_milestones','kimz_market_forecasts','kimz_supplier_scorecards','kimz_warehouse_batches','kimz_warehouse_movements','kimz_insurance_referrals'] loop
  execute format('drop policy if exists %I on public.%I',t||'_admin_all',t);
  execute format('create policy %I on public.%I for all to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role=''admin'')) with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role=''admin''))',t||'_admin_all',t);
 end loop;
end $$;
drop policy if exists kimz_supply_contracts_party_read on public.kimz_supply_contracts;
create policy kimz_supply_contracts_party_read on public.kimz_supply_contracts for select to authenticated
using (buyer_id=(select auth.uid()) or supplier_id=(select auth.uid()));
drop policy if exists kimz_contract_milestones_party_read on public.kimz_contract_milestones;
create policy kimz_contract_milestones_party_read on public.kimz_contract_milestones for select to authenticated
using (exists(select 1 from public.kimz_supply_contracts c where c.id=contract_id and (c.buyer_id=(select auth.uid()) or c.supplier_id=(select auth.uid()))));
drop policy if exists kimz_market_forecasts_published_read on public.kimz_market_forecasts;
create policy kimz_market_forecasts_published_read on public.kimz_market_forecasts for select to authenticated using (status='published');
drop policy if exists kimz_supplier_scorecards_owner_read on public.kimz_supplier_scorecards;
create policy kimz_supplier_scorecards_owner_read on public.kimz_supplier_scorecards for select to authenticated using (supplier_id=(select auth.uid()));
drop policy if exists kimz_insurance_referrals_owner_read on public.kimz_insurance_referrals;
create policy kimz_insurance_referrals_owner_read on public.kimz_insurance_referrals for select to authenticated using (farmer_id=(select auth.uid()));
drop policy if exists kimz_insurance_referrals_owner_insert on public.kimz_insurance_referrals;
create policy kimz_insurance_referrals_owner_insert on public.kimz_insurance_referrals for insert to authenticated with check (farmer_id=(select auth.uid()));
revoke all on public.kimz_supply_contracts,public.kimz_contract_milestones,public.kimz_market_forecasts,public.kimz_supplier_scorecards,public.kimz_warehouse_batches,public.kimz_warehouse_movements,public.kimz_insurance_referrals from anon;
grant select,insert,update,delete on public.kimz_supply_contracts,public.kimz_contract_milestones,public.kimz_market_forecasts,public.kimz_supplier_scorecards,public.kimz_warehouse_batches,public.kimz_warehouse_movements,public.kimz_insurance_referrals to authenticated;
