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
revoke all on function public.kimz_notify_order_events() from public,anon,authenticated;