-- KIMZ Advanced Operations Platform
-- Adds event outbox, inventory reservations, reconciliation, demand signals,
-- route planning, rule-based risk signals, IoT telemetry and API client registry.
-- See the live migration applied to project kbtrzverdkooubjcmehr.

create table if not exists public.kimz_event_outbox (
 id bigint generated always as identity primary key,event_type text not null,aggregate_type text not null,
 aggregate_id uuid,payload jsonb not null default '{}'::jsonb,created_at timestamptz not null default now(),processed_at timestamptz
);
create index if not exists kimz_event_outbox_created_idx on public.kimz_event_outbox(created_at desc);
create index if not exists kimz_event_outbox_type_idx on public.kimz_event_outbox(event_type,created_at desc);
create table if not exists public.kimz_inventory_reservations (
 id uuid primary key default gen_random_uuid(),product_id uuid not null references public.products(id),
 order_id uuid references public.orders(id),quantity numeric not null check(quantity>0),
 status text not null default 'held' check(status in ('held','released','consumed','expired')),
 idempotency_key text not null unique,expires_at timestamptz not null default(now()+interval '30 minutes'),
 created_by uuid references auth.users(id),created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index if not exists kimz_inventory_res_product_idx on public.kimz_inventory_reservations(product_id,status,expires_at);
create table if not exists public.kimz_reconciliation_runs (
 id uuid primary key default gen_random_uuid(),run_type text not null default 'internal_integrity',
 status text not null default 'completed' check(status in ('running','completed','failed')),
 checked_count integer not null default 0,exception_count integer not null default 0,
 summary jsonb not null default '{}'::jsonb,started_by uuid references auth.users(id),
 created_at timestamptz not null default now(),completed_at timestamptz
);
create table if not exists public.kimz_reconciliation_exceptions (
 id uuid primary key default gen_random_uuid(),run_id uuid not null references public.kimz_reconciliation_runs(id) on delete cascade,
 exception_type text not null,severity text not null default 'review' check(severity in ('info','review','high')),
 reference_id uuid,description text not null,expected_amount numeric,actual_amount numeric,
 status text not null default 'open' check(status in ('open','investigating','resolved','dismissed')),
 resolution_note text,created_at timestamptz not null default now(),resolved_at timestamptz
);
create index if not exists kimz_recon_exceptions_run_idx on public.kimz_reconciliation_exceptions(run_id,created_at);
create table if not exists public.kimz_demand_signals (
 id uuid primary key default gen_random_uuid(),buyer_id uuid not null references auth.users(id),commodity text not null,
 quantity numeric not null check(quantity>0),unit text not null,preferred_district text,target_price numeric check(target_price is null or target_price>=0),
 needed_by date,notes text,status text not null default 'open' check(status in ('open','matched','fulfilled','cancelled')),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create index if not exists kimz_demand_signals_open_idx on public.kimz_demand_signals(status,commodity,needed_by);
create table if not exists public.kimz_route_plans (
 id uuid primary key default gen_random_uuid(),plan_name text not null,origin text not null,destination text,
 vehicle_id uuid references public.kimz_fleet_vehicles(id),status text not null default 'draft'
 check(status in ('draft','optimised','dispatched','completed','cancelled')),
 total_distance_km numeric not null default 0 check(total_distance_km>=0),estimated_minutes integer not null default 0 check(estimated_minutes>=0),
 optimisation_method text not null default 'manual_sequence_v1',notes text,created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),updated_at timestamptz not null default now()
);
create table if not exists public.kimz_route_stops (
 id uuid primary key default gen_random_uuid(),route_plan_id uuid not null references public.kimz_route_plans(id) on delete cascade,
 stop_order integer not null check(stop_order>0),stop_name text not null,address text not null,
 delivery_id uuid references public.deliveries(id),estimated_arrival timestamptz,
 distance_from_previous_km numeric not null default 0 check(distance_from_previous_km>=0),
 service_minutes integer not null default 10 check(service_minutes>=0),
 status text not null default 'pending' check(status in ('pending','arrived','completed','skipped')),unique(route_plan_id,stop_order)
);
create index if not exists kimz_route_stops_plan_idx on public.kimz_route_stops(route_plan_id,stop_order);
create table if not exists public.kimz_fraud_risk_events (
 id uuid primary key default gen_random_uuid(),source_type text not null,source_id uuid,user_id uuid references auth.users(id),
 risk_score integer not null check(risk_score between 0 and 100),risk_level text not null check(risk_level in ('low','review','high')),
 reason_codes text[] not null default '{}',explanation text not null,status text not null default 'open'
 check(status in ('open','reviewing','cleared','escalated')),reviewed_by uuid references auth.users(id),
 reviewed_at timestamptz,review_note text,created_at timestamptz not null default now()
);
create index if not exists kimz_fraud_risk_open_idx on public.kimz_fraud_risk_events(status,risk_score desc,created_at desc);
create table if not exists public.kimz_iot_devices (
 id uuid primary key default gen_random_uuid(),device_name text not null,device_type text not null,location text,
 farmer_id uuid references auth.users(id),device_key_hash text unique,status text not null default 'registered'
 check(status in ('registered','active','paused','retired')),last_seen_at timestamptz,created_by uuid references auth.users(id),created_at timestamptz not null default now()
);
create table if not exists public.kimz_iot_readings (
 id bigint generated always as identity primary key,device_id uuid not null references public.kimz_iot_devices(id),
 metric text not null,numeric_value numeric,text_value text,unit text,observed_at timestamptz not null default now(),
 received_at timestamptz not null default now(),quality_status text not null default 'unverified'
 check(quality_status in ('unverified','valid','out_of_range','rejected')),metadata jsonb not null default '{}'::jsonb
);
create index if not exists kimz_iot_readings_device_time_idx on public.kimz_iot_readings(device_id,observed_at desc);
create table if not exists public.kimz_api_clients (
 id uuid primary key default gen_random_uuid(),client_name text not null,key_prefix text not null,key_hash text not null unique,
 scopes text[] not null default array['catalog:read']::text[],rate_limit_per_minute integer not null default 60
 check(rate_limit_per_minute between 1 and 6000),status text not null default 'active'
 check(status in ('active','revoked','suspended')),last_used_at timestamptz,created_by uuid references auth.users(id),
 created_at timestamptz not null default now(),revoked_at timestamptz
);
create index if not exists kimz_api_clients_status_idx on public.kimz_api_clients(status);

do $$
declare t text;
begin
 foreach t in array array['kimz_event_outbox','kimz_inventory_reservations','kimz_reconciliation_runs','kimz_reconciliation_exceptions','kimz_demand_signals','kimz_route_plans','kimz_route_stops','kimz_fraud_risk_events','kimz_iot_devices','kimz_iot_readings','kimz_api_clients'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('drop policy if exists %I on public.%I',t||'_admin_all',t);
  execute format('create policy %I on public.%I for all to authenticated using (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role=''admin'')) with check (exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role=''admin''))',t||'_admin_all',t);
 end loop;
end $$;
drop policy if exists kimz_demand_signals_owner_read on public.kimz_demand_signals;
create policy kimz_demand_signals_owner_read on public.kimz_demand_signals for select to authenticated using (buyer_id=(select auth.uid()));
drop policy if exists kimz_demand_signals_owner_insert on public.kimz_demand_signals;
create policy kimz_demand_signals_owner_insert on public.kimz_demand_signals for insert to authenticated with check (buyer_id=(select auth.uid()));
drop policy if exists kimz_demand_signals_owner_update on public.kimz_demand_signals;
create policy kimz_demand_signals_owner_update on public.kimz_demand_signals for update to authenticated using (buyer_id=(select auth.uid())) with check (buyer_id=(select auth.uid()));
revoke all on public.kimz_event_outbox,public.kimz_inventory_reservations,public.kimz_reconciliation_runs,public.kimz_reconciliation_exceptions,public.kimz_demand_signals,public.kimz_route_plans,public.kimz_route_stops,public.kimz_fraud_risk_events,public.kimz_iot_devices,public.kimz_iot_readings,public.kimz_api_clients from anon;
grant select on public.kimz_event_outbox,public.kimz_inventory_reservations,public.kimz_reconciliation_runs,public.kimz_reconciliation_exceptions,public.kimz_demand_signals,public.kimz_route_plans,public.kimz_route_stops,public.kimz_fraud_risk_events,public.kimz_iot_devices,public.kimz_iot_readings,public.kimz_api_clients to authenticated;
grant insert,update on public.kimz_demand_signals to authenticated;
grant usage,select on sequence public.kimz_iot_readings_id_seq to authenticated;

create or replace function public.kimz_write_event_outbox()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_id uuid;
begin
 if tg_op='DELETE' then v_id:=old.id; else v_id:=new.id; end if;
 insert into public.kimz_event_outbox(event_type,aggregate_type,aggregate_id,payload)
 values(lower(tg_table_name||'.'||tg_op),tg_table_name,v_id,jsonb_build_object('operation',tg_op,'record_id',v_id,'occurred_at',now()));
 if tg_op='DELETE' then return old; else return new; end if;
end $$;
revoke all on function public.kimz_write_event_outbox() from public,anon,authenticated;
drop trigger if exists kimz_outbox_orders on public.orders;
create trigger kimz_outbox_orders after insert or update or delete on public.orders for each row execute function public.kimz_write_event_outbox();
drop trigger if exists kimz_outbox_products on public.products;
create trigger kimz_outbox_products after insert or update or delete on public.products for each row execute function public.kimz_write_event_outbox();
drop trigger if exists kimz_outbox_deliveries on public.deliveries;
create trigger kimz_outbox_deliveries after insert or update or delete on public.deliveries for each row execute function public.kimz_write_event_outbox();
drop trigger if exists kimz_outbox_payment_transactions on public.payment_transactions;
create trigger kimz_outbox_payment_transactions after insert or update on public.payment_transactions for each row execute function public.kimz_write_event_outbox();

create or replace function public.kimz_inventory_reserve(p_product_id uuid,p_quantity numeric,p_order_id uuid,p_idempotency_key text)
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_product public.products%rowtype; v_reserved numeric; v_id uuid;
begin
 if v_user is null or not exists(select 1 from public.profiles where id=v_user and role='admin') then raise exception 'Administrator access required'; end if;
 if p_quantity is null or p_quantity<=0 or length(coalesce(p_idempotency_key,''))<8 then raise exception 'Valid quantity and idempotency key required'; end if;
 select id into v_id from public.kimz_inventory_reservations where idempotency_key=p_idempotency_key;
 if v_id is not null then return v_id; end if;
 select * into v_product from public.products where id=p_product_id for update;
 if not found or v_product.status<>'active' then raise exception 'Active product not found'; end if;
 select coalesce(sum(quantity),0) into v_reserved from public.kimz_inventory_reservations where product_id=p_product_id and status='held' and expires_at>now();
 if p_quantity+v_reserved>v_product.stock_quantity then raise exception 'Insufficient unreserved stock'; end if;
 insert into public.kimz_inventory_reservations(product_id,order_id,quantity,idempotency_key,created_by)
 values(p_product_id,p_order_id,p_quantity,p_idempotency_key,v_user) returning id into v_id;
 return v_id;
end $$;
revoke all on function public.kimz_inventory_reserve(uuid,numeric,uuid,text) from public,anon;
grant execute on function public.kimz_inventory_reserve(uuid,numeric,uuid,text) to authenticated;

create or replace function public.kimz_run_financial_reconciliation()
returns uuid language plpgsql security definer set search_path=public,pg_temp as $$
declare v_user uuid:=auth.uid(); v_run uuid; v_count integer:=0; v_ex integer:=0;
begin
 if v_user is null or not exists(select 1 from public.profiles where id=v_user and role='admin') then raise exception 'Administrator access required'; end if;
 insert into public.kimz_reconciliation_runs(started_by,status) values(v_user,'running') returning id into v_run;
 insert into public.kimz_reconciliation_exceptions(run_id,exception_type,severity,reference_id,description,expected_amount,actual_amount)
 select v_run,'payment_order_amount_mismatch','high',pt.id,'Successful payment amount differs from the associated order total.',o.total_amount,pt.amount
 from public.payment_transactions pt join public.orders o on o.id=pt.order_id
 where lower(coalesce(pt.status,'')) in ('successful','success','completed','paid') and abs(coalesce(pt.amount,0)-coalesce(o.total_amount,0))>0.01;
 get diagnostics v_ex = row_count;
 insert into public.kimz_reconciliation_exceptions(run_id,exception_type,severity,reference_id,description,actual_amount)
 select v_run,'successful_payment_missing_order','high',pt.id,'Successful order payment has no matching order record.',pt.amount
 from public.payment_transactions pt left join public.orders o on o.id=pt.order_id
 where lower(coalesce(pt.status,'')) in ('successful','success','completed','paid') and pt.order_id is not null and o.id is null;
 get diagnostics v_count = row_count; v_ex:=v_ex+v_count;
 select count(*) into v_count from public.payment_transactions;
 update public.kimz_reconciliation_runs set status='completed',checked_count=v_count,exception_count=v_ex,
 summary=jsonb_build_object('payment_transactions_checked',v_count,'exceptions_created',v_ex,'scope','internal database consistency; not bank/provider settlement'),
 completed_at=now() where id=v_run;
 return v_run;
end $$;
revoke all on function public.kimz_run_financial_reconciliation() from public,anon;
grant execute on function public.kimz_run_financial_reconciliation() to authenticated;

create or replace function public.kimz_score_payment_risk()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_score integer:=0; v_reasons text[]:='{}'; v_count integer:=0; v_level text;
begin
 if coalesce(new.amount,0)>=5000000 then v_score:=v_score+35; v_reasons:=array_append(v_reasons,'large_value_transaction'); end if;
 if lower(coalesce(new.status,'')) in ('failed','declined') then
  select count(*) into v_count from public.payment_transactions where customer_id=new.customer_id and lower(coalesce(status,'')) in ('failed','declined') and created_at>now()-interval '24 hours';
  if v_count>=3 then v_score:=v_score+35; v_reasons:=array_append(v_reasons,'repeated_payment_failures_24h'); end if;
 end if;
 if v_score>0 then
  v_level:=case when v_score>=60 then 'high' when v_score>=30 then 'review' else 'low' end;
  insert into public.kimz_fraud_risk_events(source_type,source_id,user_id,risk_score,risk_level,reason_codes,explanation)
  values('payment_transaction',new.id,new.customer_id,least(v_score,100),v_level,v_reasons,
  'Rule-based signal for administrator review only. This is not a finding of fraud and does not automatically block payment.');
 end if;
 return new;
end $$;
revoke all on function public.kimz_score_payment_risk() from public,anon,authenticated;
drop trigger if exists kimz_payment_risk_signal on public.payment_transactions;
create trigger kimz_payment_risk_signal after insert or update of status,amount on public.payment_transactions for each row execute function public.kimz_score_payment_risk();
do $$ begin
 if not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='kimz_event_outbox') then
  alter publication supabase_realtime add table public.kimz_event_outbox;
 end if;
end $$;
