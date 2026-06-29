-- ==========================================
-- 0057_pharmacy_inventory_and_delivery.sql
-- Pharmacy Inventory and Delivery Tracking
-- ==========================================

-- 1. Create pharmacy_inventory table
CREATE TABLE IF NOT EXISTS public.pharmacy_inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    pharmacy_id UUID REFERENCES public.pharmacies(id) ON DELETE CASCADE NOT NULL,
    medication_name TEXT NOT NULL,
    stock_level INTEGER NOT NULL DEFAULT 0,
    reorder_point INTEGER NOT NULL DEFAULT 10,
    unit_price DECIMAL(10, 2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(pharmacy_id, medication_name)
);

-- RLS Policies
ALTER TABLE public.pharmacy_inventory ENABLE ROW LEVEL SECURITY;

-- Pharmacy staff can view inventory for their pharmacy
CREATE POLICY "Pharmacy staff can view their inventory"
    ON public.pharmacy_inventory FOR SELECT
    USING (
        pharmacy_id IN (
            SELECT pharmacy_id FROM public.pharmacy_staff WHERE user_id = auth.uid()
        )
    );

-- Pharmacy staff can insert inventory for their pharmacy
CREATE POLICY "Pharmacy staff can insert inventory"
    ON public.pharmacy_inventory FOR INSERT
    WITH CHECK (
        pharmacy_id IN (
            SELECT pharmacy_id FROM public.pharmacy_staff WHERE user_id = auth.uid()
        )
    );

-- Pharmacy staff can update inventory for their pharmacy
CREATE POLICY "Pharmacy staff can update inventory"
    ON public.pharmacy_inventory FOR UPDATE
    USING (
        pharmacy_id IN (
            SELECT pharmacy_id FROM public.pharmacy_staff WHERE user_id = auth.uid()
        )
    );

-- Pharmacy staff can delete inventory for their pharmacy
CREATE POLICY "Pharmacy staff can delete inventory"
    ON public.pharmacy_inventory FOR DELETE
    USING (
        pharmacy_id IN (
            SELECT pharmacy_id FROM public.pharmacy_staff WHERE user_id = auth.uid()
        )
    );

-- 2. Update pharmacy_orders status check constraint to include out_for_delivery and delivered
DO $$
DECLARE
    constraint_name text;
BEGIN
    SELECT conname INTO constraint_name
    FROM pg_constraint
    WHERE conrelid = 'public.pharmacy_orders'::regclass
      AND contype = 'c'
      AND pg_get_constraintdef(oid) LIKE '%status%';
      
    IF constraint_name IS NOT NULL THEN
        EXECUTE 'ALTER TABLE public.pharmacy_orders DROP CONSTRAINT ' || constraint_name;
    END IF;
END $$;

ALTER TABLE public.pharmacy_orders 
ADD CONSTRAINT pharmacy_orders_status_check 
CHECK (status IN ('pending_patient_approval', 'sent_to_pharmacy', 'processing', 'ready_for_pickup', 'out_for_delivery', 'delivered', 'completed', 'cancelled'));
