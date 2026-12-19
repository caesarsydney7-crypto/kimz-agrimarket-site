create policy "kimz_owner_insert_cold_chain" on public.kimz_cold_chain_logs for insert to authenticated with check (recorded_by=auth.uid());
create policy "kimz_owner_read_cold_chain" on public.kimz_cold_chain_logs for select to authenticated using (recorded_by=auth.uid());
create policy "kimz_owner_read_processing" on public.kimz_processing_batches for select to authenticated using (processor_id=auth.uid());
create policy "kimz_owner_insert_processing" on public.kimz_processing_batches for insert to authenticated with check (processor_id=auth.uid());
create policy "kimz_owner_read_fleet_jobs" on public.kimz_fleet_jobs for select to authenticated using (false);