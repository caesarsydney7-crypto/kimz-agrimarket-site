create table if not exists public.kimz_api_usage_buckets(client_id uuid not null references public.kimz_api_clients(id) on delete cascade,bucket_start timestamptz not null,request_count integer not null default 0 check(request_count>=0),primary key(client_id,bucket_start));
alter table public.kimz_api_usage_buckets enable row level security;
revoke all on public.kimz_api_usage_buckets from anon,authenticated;
create or replace function public.kimz_consume_api_quota(p_client_id uuid,p_limit integer)
returns boolean language plpgsql security definer set search_path=public,pg_temp as $$
declare v_count integer;
begin
 if p_limit<1 or p_limit>6000 then return false; end if;
 insert into public.kimz_api_usage_buckets(client_id,bucket_start,request_count)
 values(p_client_id,date_trunc('minute',now()),1)
 on conflict(client_id,bucket_start) do update
 set request_count=kimz_api_usage_buckets.request_count+1
 where kimz_api_usage_buckets.request_count<p_limit
 returning request_count into v_count;
 if not found then return false; end if;
 return true;
end $$;
revoke all on function public.kimz_consume_api_quota(uuid,integer) from public,anon,authenticated;
grant execute on function public.kimz_consume_api_quota(uuid,integer) to service_role;
alter function public.kimz_inventory_reserve(uuid,numeric,uuid,text) security invoker;
alter function public.kimz_run_financial_reconciliation() security invoker;
