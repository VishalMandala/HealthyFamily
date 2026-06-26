CREATE TABLE public.insurance_marketplace_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    provider_name TEXT NOT NULL,
    plan_name TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('family_floater', 'individual')),
    base_premium INTEGER NOT NULL,
    features JSONB NOT NULL DEFAULT '[]'::jsonb,
    details JSONB NOT NULL DEFAULT '{}'::jsonb,
    rating NUMERIC(2,1) NOT NULL DEFAULT 4.0,
    network_hospitals INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.insurance_marketplace_plans ENABLE ROW LEVEL SECURITY;

-- Anyone can read the plans (authenticated users for the dashboard)
CREATE POLICY "Anyone can view marketplace plans"
ON public.insurance_marketplace_plans FOR SELECT
TO authenticated
USING (true);

-- Insert Seed Data
INSERT INTO public.insurance_marketplace_plans (provider_name, plan_name, type, base_premium, features, details, rating, network_hospitals) VALUES
(
    'HDFC ERGO', 
    'Optima Secure', 
    'family_floater', 
    18500, 
    '["4X Coverage from Day 1", "Zero Co-payment", "Pre & Post hospitalisation (60 & 180 days)", "Free Preventive Health Checkup"]'::jsonb,
    '{"roomRent": "Any Room Category (No Cap)", "coPay": "0% Co-payment", "waitingPeriod": "3 Years for Pre-existing Diseases", "prePostHospitalization": "60 Days Pre & 180 Days Post", "dayCare": "All Day Care Procedures Covered", "maternity": "Not Covered"}'::jsonb,
    4.8, 
    11000
),
(
    'Niva Bupa', 
    'ReAssure 2.0', 
    'family_floater', 
    16200, 
    '["Unlimited Restoration", "Booster+ (Carry forward unutilized sum)", "Discount on renewal for being healthy", "No room rent cap"]'::jsonb,
    '{"roomRent": "Any Room Category (No Cap)", "coPay": "0% Co-payment", "waitingPeriod": "3 Years for Pre-existing Diseases", "prePostHospitalization": "60 Days Pre & 180 Days Post", "dayCare": "All Day Care Procedures Covered", "maternity": "Not Covered"}'::jsonb,
    4.7, 
    10000
),
(
    'Care Health Insurance', 
    'Care Supreme', 
    'family_floater', 
    14900, 
    '["Cumulative Bonus up to 500%", "Unlimited automatic recharge", "Ayush treatments covered", "Annual health checkup"]'::jsonb,
    '{"roomRent": "Single Private Room", "coPay": "0% Co-payment", "waitingPeriod": "4 Years for Pre-existing Diseases", "prePostHospitalization": "60 Days Pre & 90 Days Post", "dayCare": "540+ Day Care Procedures", "maternity": "Not Covered"}'::jsonb,
    4.6, 
    9400
),
(
    'Star Health', 
    'Family Health Optima', 
    'family_floater', 
    17500, 
    '["Auto Restoration of Sum Insured", "Newborn baby cover", "Domiciliary hospitalization", "Cover for assisted reproduction"]'::jsonb,
    '{"roomRent": "Single Standard A/C Room", "coPay": "20% Co-pay for age > 60", "waitingPeriod": "4 Years for Pre-existing Diseases", "prePostHospitalization": "60 Days Pre & 90 Days Post", "dayCare": "All Day Care Procedures Covered", "maternity": "Covered after 24 months"}'::jsonb,
    4.5, 
    14000
),
(
    'ICICI Lombard', 
    'Health AdvantEdge', 
    'individual', 
    9500, 
    '["Global Cover", "Maternity Cover included", "Bariatric surgery cover", "Convalescence benefit"]'::jsonb,
    '{"roomRent": "Any Room Category (No Cap)", "coPay": "0% Co-payment", "waitingPeriod": "2 Years for Pre-existing Diseases", "prePostHospitalization": "60 Days Pre & 90 Days Post", "dayCare": "All Day Care Procedures Covered", "maternity": "Covered up to ₹50,000"}'::jsonb,
    4.6, 
    7500
),
(
    'Aditya Birla', 
    'Activ Health Platinum', 
    'individual', 
    10200, 
    '["Earn HealthReturns™ up to 100%", "Chronic management program", "Expert health coach", "Mental illness cover"]'::jsonb,
    '{"roomRent": "Single Private Room", "coPay": "0% Co-payment", "waitingPeriod": "3 Years for Pre-existing Diseases", "prePostHospitalization": "60 Days Pre & 90 Days Post", "dayCare": "527 Day Care Procedures", "maternity": "Not Covered"}'::jsonb,
    4.5, 
    10500
);
