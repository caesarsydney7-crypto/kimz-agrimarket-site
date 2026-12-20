-- Restrict partner-submitted records to their intended account types.
drop policy if exists kimz_demand_signals_owner_insert on public.kimz_demand_signals;
create policy kimz_demand_signals_owner_insert on public.kimz_demand_signals
for insert to authenticated
with check (buyer_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='customer'));
drop policy if exists kimz_insurance_referrals_owner_insert on public.kimz_insurance_referrals;
create policy kimz_insurance_referrals_owner_insert on public.kimz_insurance_referrals
for insert to authenticated
with check (farmer_id=(select auth.uid()) and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='farmer'));