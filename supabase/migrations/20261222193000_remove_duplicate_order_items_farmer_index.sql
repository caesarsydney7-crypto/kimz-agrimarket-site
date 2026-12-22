-- Remove a redundant index; order_items_farmer_id_idx already covers farmer_id.
DROP INDEX IF EXISTS public.order_items_farmer_idx;
