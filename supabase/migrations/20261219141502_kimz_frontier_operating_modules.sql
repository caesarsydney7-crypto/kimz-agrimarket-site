create table if not exists public.kimz_fleet_vehicles (
 id uuid primary key default gen_random_uuid(), vehicle_name text not null, registration_number text not null unique,
 vehicle_type text not null default 'truck', capacity numeric not null default 0 check(capacity>=0), capacity_unit text not null default 'tonnes',
 driver_name text, driver_phone text, district text, status text not null default 'available' check(status in ('available','on_trip','maintenance','inactive')),
 notes text, created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.kimz_fleet_jobs (
 id uuid primary key default gen_random_uuid(), delivery_id uuid references public.deliveries(id) on delete set null,
 vehicle_id uuid references public.kimz_fleet_vehicles(id) on delete set null, origin text not null, destination text not null,
 cargo_description text not null, quantity numeric not null default 0 check(quantity>=0), status text not null default 'planned'
 check(status in ('planned','assigned','loading','in_transit','completed','cancelled')),
 departure_at timestamptz, arrival_at timestamptz, notes text, created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.kimz_export_shipments (
 id uuid primary key default gen_random_uuid(), reference_code text not null unique, exporter_id uuid references auth.users(id),
 commodity text not null, quantity numeric not null check(quantity>0), unit text not null, destination_country text not null,
 buyer_name text, target_departure date, certificate_status text not null default 'not_started'
 check(certificate_status in ('not_started','in_progress','submitted','verified','rejected')),
 shipment_status text not null default 'planning' check(shipment_status in ('planning','quality_check','documentation','ready_for_dispatch','in_transit','delivered','on_hold')),
 tracking_reference text, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.kimz_cold_chain_logs (
 id uuid primary key default gen_random_uuid(), shipment_reference text, product_description text not null, storage_location text not null,
 temperature_c numeric not null, acceptable_min_c numeric, acceptable_max_c numeric, observed_at timestamptz not null default now(),
 recorded_by uuid references auth.users(id), condition text not null default 'recorded' check(condition in ('recorded','within_range','excursion','action_required')),
 corrective_action text, created_at timestamptz not null default now()
);
create table if not exists public.kimz_finance_applications (
 id uuid primary key default gen_random_uuid(), applicant_id uuid not null references auth.users(id), applicant_type text not null default 'farmer'
 check(applicant_type in ('farmer','business','transporter')), service_type text not null check(service_type in ('working_capital','equipment','input_finance','invoice_finance','insurance_referral','other')),
 amount_requested numeric not null check(amount_requested>0), purpose text not null, district text, phone text,
 status text not null default 'submitted' check(status in ('submitted','under_review','referred_to_partner','approved_by_partner','declined','withdrawn')),
 partner_name text, admin_notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.kimz_processing_batches (
 id uuid primary key default gen_random_uuid(), batch_reference text not null unique, processor_id uuid references auth.users(id),
 input_commodity text not null, input_quantity numeric not null check(input_quantity>0), input_unit text not null,
 output_product text, output_quantity numeric check(output_quantity is null or output_quantity>=0), output_unit text,
 process_type text not null, facility text, status text not null default 'planned'
 check(status in ('planned','processing','quality_check','completed','rejected')),
 processed_at timestamptz, notes text, created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.kimz_weather_risk_advisories (
 id uuid primary key default gen_random_uuid(), district text not null, hazard_type text not null,
 severity text not null check(severity in ('low','moderate','high','critical')), headline text not null, advisory text not null,
 valid_from timestamptz not null default now(), valid_until timestamptz, source_name text, status text not null default 'published'
 check(status in ('draft','published','expired')), created_by uuid references auth.users(id), created_at timestamptz not null default now()
);
create table if not exists public.kimz_traceability_events (
 id uuid primary key default gen_random_uuid(), batch_reference text not null, product_id uuid references public.products(id) on delete set null,
 farmer_id uuid references auth.users(id), event_type text not null check(event_type in ('planted','harvested','collected','inspected','stored','processed','dispatched','delivered')),
 event_date timestamptz not null default now(), location text, quantity numeric check(quantity is null or quantity>=0), unit text,
 notes text, recorded_by uuid references auth.users(id), visibility text not null default 'public' check(visibility in ('public','internal')),
 created_at timestamptz not null default now()
);
create table if not exists public.kimz_procurement_tenders (
 id uuid primary key default gen_random_uuid(), tender_reference text not null unique, title text not null, buyer_name text not null,
 commodity text not null, quantity numeric not null check(quantity>0), unit text not null, delivery_district text not null,
 closing_at timestamptz not null, indicative_price numeric check(indicative_price is null or indicative_price>=0),
 requirements text, status text not null default 'draft' check(status in ('draft','open','under_review','awarded','closed','cancelled')),
 created_by uuid references auth.users(id), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.kimz_procurement_responses (
 id uuid primary key default gen_random_uuid(), tender_id uuid not null references public.kimz_procurement_tenders(id) on delete cascade,
 supplier_id uuid not null references auth.users(id), offered_quantity numeric not null check(offered_quantity>0),
 offered_price numeric not null check(offered_price>=0), availability_date date, message text,
 status text not null default 'submitted' check(status in ('submitted','shortlisted','accepted','rejected','withdrawn')),
 created_at timestamptz not null default now(), unique(tender_id,supplier_id)
);
do $$
declare t text;
begin
 foreach t in array array['kimz_fleet_vehicles','kimz_fleet_jobs','kimz_export_shipments','kimz_cold_chain_logs','kimz_finance_applications','kimz_processing_batches','kimz_weather_risk_advisories','kimz_traceability_events','kimz_procurement_tenders','kimz_procurement_responses']
 loop execute format('alter table public.%I enable row level security',t); end loop;
end $$;
create policy "kimz_admin_all_frontier" on public.kimz_fleet_vehicles for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_fleet_jobs for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_export_shipments for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_cold_chain_logs for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_finance_applications for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_processing_batches for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_weather_risk_advisories for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_traceability_events for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_procurement_tenders for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_admin_all_frontier" on public.kimz_procurement_responses for all to authenticated using (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin')) with check (exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'));
create policy "kimz_owner_read_finance" on public.kimz_finance_applications for select to authenticated using (applicant_id=auth.uid());
create policy "kimz_owner_insert_finance" on public.kimz_finance_applications for insert to authenticated with check (applicant_id=auth.uid() and status='submitted');
create policy "kimz_owner_read_exports" on public.kimz_export_shipments for select to authenticated using (exporter_id=auth.uid());
create policy "kimz_owner_insert_exports" on public.kimz_export_shipments for insert to authenticated with check (exporter_id=auth.uid() and shipment_status='planning');
create policy "kimz_authenticated_read_weather" on public.kimz_weather_risk_advisories for select to authenticated using (status='published' and (valid_until is null or valid_until>now()));
create policy "kimz_authenticated_read_open_tenders" on public.kimz_procurement_tenders for select to authenticated using (status='open' and closing_at>now());
create policy "kimz_supplier_read_responses" on public.kimz_procurement_responses for select to authenticated using (supplier_id=auth.uid());
create policy "kimz_supplier_insert_responses" on public.kimz_procurement_responses for insert to authenticated with check (supplier_id=auth.uid() and status='submitted' and exists(select 1 from public.kimz_procurement_tenders t where t.id=tender_id and t.status='open' and t.closing_at>now()));
create policy "kimz_owner_read_traceability" on public.kimz_traceability_events for select to authenticated using (visibility='public' or farmer_id=auth.uid());
create policy "kimz_owner_insert_traceability" on public.kimz_traceability_events for insert to authenticated with check (recorded_by=auth.uid() and (farmer_id is null or farmer_id=auth.uid()));
grant select,insert,update,delete on public.kimz_fleet_vehicles,public.kimz_fleet_jobs,public.kimz_export_shipments,public.kimz_cold_chain_logs,public.kimz_finance_applications,public.kimz_processing_batches,public.kimz_weather_risk_advisories,public.kimz_traceability_events,public.kimz_procurement_tenders,public.kimz_procurement_responses to authenticated;
revoke all on public.kimz_fleet_vehicles,public.kimz_fleet_jobs,public.kimz_export_shipments,public.kimz_cold_chain_logs,public.kimz_finance_applications,public.kimz_processing_batches,public.kimz_weather_risk_advisories,public.kimz_traceability_events,public.kimz_procurement_tenders,public.kimz_procurement_responses from anon;
