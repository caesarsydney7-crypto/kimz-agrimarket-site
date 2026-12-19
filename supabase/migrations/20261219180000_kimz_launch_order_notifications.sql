alter table public.notifications add column if not exists reference_id uuid;
alter table public.notifications add column if not exists event_key text;
create unique index if not exists notifications_user_event_key_uq on public.notifications(user_id,event_key) where event_key is not null;

create or replace function public.kimz_notify_order_events()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_title text; v_body text; v_event text; v_farmer record;
begin
 if tg_op='INSERT' then
  insert into public.notifications(user_id,title,body,notification_type,reference_id,event_key)
  values(new.customer_id,'Order received','Your KIMZ order '||new.order_number||' has been created. You will receive updates as it progresses.','order',new.id,'order:'||new.id::text||':created')
  on conflict(user_id,event_key) where event_key is not null do nothing;
  return new;
 end if;
 if new.status is distinct from old.status then
  v_title:=case new.status when 'paid' then 'Payment confirmed' when 'confirmed' then 'Order confirmed' when 'processing' then 'Farmer is preparing your order' when 'ready_for_dispatch' then 'Order ready for dispatch' when 'in_transit' then 'Order on the way' when 'delivered' then 'Order delivered' when 'cancelled' then 'Order cancelled' when 'refunded' then 'Order refunded' when 'disputed' then 'Order under review' else 'Order update' end;
  v_body:='Order '||new.order_number||' status changed to '||replace(new.status,'_',' ')||'.';
  v_event:='order:'||new.id::text||':status:'||new.status;
  insert into public.notifications(user_id,title,body,notification_type,reference_id,event_key) values(new.customer_id,v_title,v_body,'order',new.id,v_event) on conflict(user_id,event_key) where event_key is not null do nothing;
  for v_farmer in select distinct farmer_id from public.order_items where order_id=new.id loop
   insert into public.notifications(user_id,title,body,notification_type,reference_id,event_key) values(v_farmer.farmer_id,v_title,'Order '||new.order_number||' is now '||replace(new.status,'_',' ')||'.','order',new.id,v_event||':farmer:'||v_farmer.farmer_id::text) on conflict(user_id,event_key) where event_key is not null do nothing;
  end loop;
 end if;
 return new;
end $$;
create or replace function public.kimz_notify_farmer_new_order()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_order public.orders%rowtype;
begin
 select * into v_order from public.orders where id=new.order_id;
 if not found then return new; end if;
 insert into public.notifications(user_id,title,body,notification_type,reference_id,event_key)
 values(new.farmer_id,'New customer order','You have a new order '||v_order.order_number||' for '||new.product_name_snapshot||' ('||new.quantity||' '||new.unit_snapshot||').','order',new.order_id,'order:'||new.order_id::text||':farmer:'||new.farmer_id::text||':new')
 on conflict(user_id,event_key) where event_key is not null do nothing;
 return new;
end $$;

create or replace function public.kimz_notify_payment_success()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
declare v_order public.orders%rowtype;
begin
 if new.status='successful' and (tg_op='INSERT' or (tg_op='UPDATE' and old.status is distinct from new.status)) then
  if new.order_id is not null then
   select * into v_order from public.orders where id=new.order_id;
   if found then
    insert into public.notifications(user_id,title,body,notification_type,reference_id,event_key) values(new.customer_id,'Payment confirmed','Payment for order '||v_order.order_number||' has been confirmed.','payment',new.order_id,'payment:'||new.id::text||':successful') on conflict(user_id,event_key) where event_key is not null do nothing;
   end if;
  else
   insert into public.notifications(user_id,title,body,notification_type,event_key) values(new.customer_id,'Wallet deposit confirmed','Your wallet deposit of UGX '||to_char(new.amount,'FM999,999,999,990')||' has been confirmed.','payment','payment:'||new.id::text||':successful') on conflict(user_id,event_key) where event_key is not null do nothing;
  end if;
 end if;
 return new;
end $$;

drop trigger if exists kimz_notify_order_events on public.orders;
create trigger kimz_notify_order_events after insert or update of status on public.orders for each row execute function public.kimz_notify_order_events();
drop trigger if exists kimz_notify_farmer_new_order on public.order_items;
create trigger kimz_notify_farmer_new_order after insert on public.order_items for each row execute function public.kimz_notify_farmer_new_order();
drop trigger if exists kimz_notify_payment_success on public.payment_transactions;
create trigger kimz_notify_payment_success after insert or update of status on public.payment_transactions for each row execute function public.kimz_notify_payment_success();

revoke all on function public.kimz_notify_order_events() from public,anon,authenticated;
revoke all on function public.kimz_notify_farmer_new_order() from public,anon,authenticated;
revoke all on function public.kimz_notify_payment_success() from public,anon,authenticated;

do $$
begin
 if exists(select 1 from pg_publication where pubname='supabase_realtime')
 and not exists(select 1 from pg_publication_tables where pubname='supabase_realtime' and schemaname='public' and tablename='notifications') then
  alter publication supabase_realtime add table public.notifications;
 end if;
end $$;