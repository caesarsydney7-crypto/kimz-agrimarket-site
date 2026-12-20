-- Enforce signed stock movements and restore exhausted batches only when safe.
do $$
begin
 if not exists(select 1 from pg_constraint where conname='kimz_warehouse_movement_direction_check' and conrelid='public.kimz_warehouse_movements'::regclass) then
  alter table public.kimz_warehouse_movements add constraint kimz_warehouse_movement_direction_check
  check (
   (movement_type in ('receipt','adjustment_in','transfer_in') and quantity_delta>0)
   or (movement_type in ('dispatch','adjustment_out','spoilage','transfer_out') and quantity_delta<0)
  );
 end if;
end $$;
create or replace function public.kimz_apply_warehouse_movement()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_new numeric;
begin
 update public.kimz_warehouse_batches
 set quantity_remaining=quantity_remaining+new.quantity_delta,
     batch_status=case
       when expiry_date is not null and expiry_date<current_date then 'expired'
       when quantity_remaining+new.quantity_delta<=0 then 'depleted'
       when new.quantity_delta>0 and batch_status='depleted' and condition_status='good' then 'available'
       else batch_status end
 where id=new.batch_id
 returning quantity_remaining into v_new;
 if not found then raise exception 'Warehouse batch not found'; end if;
 if v_new<0 then raise exception 'Movement exceeds remaining batch quantity'; end if;
 return new;
end $$;
revoke all on function public.kimz_apply_warehouse_movement() from public,anon,authenticated;