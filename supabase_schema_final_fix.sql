-- Comprehensive Schema Update for 3D ERP
-- This script ensures all tables and columns used in the application exist and are correctly configured.

-- 1. Customers Table
CREATE TABLE IF NOT EXISTS public.customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    full_name TEXT,
    name TEXT,
    cpf TEXT UNIQUE,
    whatsapp TEXT,
    email TEXT,
    address_street TEXT,
    address_number TEXT,
    address_neighborhood TEXT,
    address_city TEXT,
    address_state TEXT,
    address_zip TEXT,
    notes TEXT
);

-- Ensure name is nullable if it already exists
ALTER TABLE public.customers ALTER COLUMN name DROP NOT NULL;

-- 2. Categories Table
CREATE TABLE IF NOT EXISTS public.categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    "order" INTEGER DEFAULT 0,
    active BOOLEAN DEFAULT true
);

-- 3. Products Table
CREATE TABLE IF NOT EXISTS public.products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    name TEXT NOT NULL,
    slug TEXT UNIQUE NOT NULL,
    description TEXT,
    price NUMERIC DEFAULT 0,
    discount_price NUMERIC,
    image_url TEXT,
    category_id UUID REFERENCES public.categories(id),
    featured BOOLEAN DEFAULT false,
    active BOOLEAN DEFAULT true,
    filters TEXT[] DEFAULT '{}',
    variations JSONB DEFAULT '[]'::jsonb,
    main_variation_name TEXT,
    product_type TEXT,
    default_sale_price NUMERIC
);

-- 4. Sales Table
CREATE TABLE IF NOT EXISTS public.sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    sale_number TEXT UNIQUE NOT NULL,
    customer_id UUID REFERENCES public.customers(id),
    product_id UUID REFERENCES public.products(id),
    product_name_snapshot TEXT NOT NULL,
    product_description_snapshot TEXT,
    sale_status TEXT DEFAULT 'pending',
    source_channel TEXT,
    subtotal_cost NUMERIC DEFAULT 0,
    profit_mode TEXT,
    profit_value NUMERIC,
    suggested_sale_price NUMERIC,
    final_sale_price NUMERIC DEFAULT 0,
    estimated_profit_amount NUMERIC DEFAULT 0,
    estimated_profit_margin NUMERIC DEFAULT 0,
    delivery_deadline_text TEXT,
    whatsapp_number_used TEXT,
    coupon_code TEXT,
    discount_amount NUMERIC DEFAULT 0,
    items JSONB DEFAULT '[]'::jsonb,
    pix_qr_code TEXT,
    pix_copy_paste TEXT,
    notes TEXT
);

-- 5. Sale Details Tables
CREATE TABLE IF NOT EXISTS public.sale_filaments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
    color_name TEXT,
    price_per_kg NUMERIC,
    price_per_gram NUMERIC,
    grams_used NUMERIC,
    total_cost NUMERIC
);

CREATE TABLE IF NOT EXISTS public.sale_energy_costs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
    printer_power_watts NUMERIC,
    print_time_minutes NUMERIC,
    energy_rate_per_kwh NUMERIC,
    consumption_kwh NUMERIC,
    total_energy_cost NUMERIC
);

CREATE TABLE IF NOT EXISTS public.sale_costs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    sale_id UUID REFERENCES public.sales(id) ON DELETE CASCADE,
    cost_type TEXT,
    description TEXT,
    total_cost NUMERIC
);

-- 6. Stock Items Table
CREATE TABLE IF NOT EXISTS public.stock_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    item_name TEXT NOT NULL,
    stock_type TEXT DEFAULT 'product',
    quantity NUMERIC DEFAULT 0,
    unit TEXT DEFAULT 'unit',
    minimum_quantity NUMERIC DEFAULT 0,
    location_note TEXT,
    notes TEXT,
    category_id UUID REFERENCES public.categories(id),
    product_id UUID REFERENCES public.products(id)
);

-- 7. Stock Movements Table
CREATE TABLE IF NOT EXISTS public.stock_movements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    stock_item_id UUID REFERENCES public.stock_items(id) ON DELETE CASCADE,
    movement_type TEXT NOT NULL,
    quantity NUMERIC NOT NULL,
    reference_type TEXT DEFAULT 'manual',
    note TEXT
);

-- 8. Product Filters Table
CREATE TABLE IF NOT EXISTS public.product_filters (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    name TEXT NOT NULL,
    active BOOLEAN DEFAULT true
);

-- 9. Coupons Table
CREATE TABLE IF NOT EXISTS public.coupons (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    code TEXT UNIQUE NOT NULL,
    discount_type TEXT DEFAULT 'percentage',
    discount_value NUMERIC DEFAULT 0,
    min_purchase NUMERIC DEFAULT 0,
    active BOOLEAN DEFAULT true,
    usage_limit INTEGER,
    usage_count INTEGER DEFAULT 0,
    expires_at TIMESTAMPTZ
);

-- 10. Store Settings Table
CREATE TABLE IF NOT EXISTS public.store_settings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    created_at TIMESTAMPTZ DEFAULT now(),
    store_name TEXT NOT NULL,
    whatsapp TEXT,
    address TEXT,
    shipping_cost NUMERIC DEFAULT 0,
    free_shipping_threshold NUMERIC DEFAULT 0,
    instagram_url TEXT,
    facebook_url TEXT,
    pix_discount_enabled BOOLEAN DEFAULT false,
    pix_discount_percent NUMERIC DEFAULT 0,
    welcome_coupon_enabled BOOLEAN DEFAULT false,
    welcome_coupon_code TEXT,
    welcome_coupon_discount NUMERIC DEFAULT 0,
    primary_color TEXT DEFAULT '#F27D26',
    banner_text TEXT,
    banner_image_url TEXT,
    filters TEXT[] DEFAULT '{}',
    default_kwh_cost NUMERIC DEFAULT 0.95,
    default_profit_margin NUMERIC DEFAULT 100,
    default_production_deadline_days INTEGER DEFAULT 3,
    pix_key TEXT,
    pix_receiver_name TEXT,
    pix_receiver_city TEXT
);

-- Add missing columns to existing tables (Safety check)
DO $$ 
BEGIN 
    -- Customers
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='customers' AND column_name='full_name') THEN
        ALTER TABLE public.customers ADD COLUMN full_name TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='customers' AND column_name='address_city') THEN
        ALTER TABLE public.customers ADD COLUMN address_city TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='customers' AND column_name='address_state') THEN
        ALTER TABLE public.customers ADD COLUMN address_state TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='customers' AND column_name='cpf') THEN
        ALTER TABLE public.customers ADD COLUMN cpf TEXT;
    END IF;

    -- Sales
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='sale_number') THEN
        ALTER TABLE public.sales ADD COLUMN sale_number TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='sale_status') THEN
        ALTER TABLE public.sales ADD COLUMN sale_status TEXT DEFAULT 'pending';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='discount_amount') THEN
        ALTER TABLE public.sales ADD COLUMN discount_amount NUMERIC DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='final_sale_price') THEN
        ALTER TABLE public.sales ADD COLUMN final_sale_price NUMERIC DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='coupon_code') THEN
        ALTER TABLE public.sales ADD COLUMN coupon_code TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='estimated_profit_amount') THEN
        ALTER TABLE public.sales ADD COLUMN estimated_profit_amount NUMERIC DEFAULT 0;
    END IF;
    -- Fix 'product_name' constraint if it exists from old migrations
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='product_name') THEN
        ALTER TABLE public.sales ALTER COLUMN product_name DROP NOT NULL;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='delivery_deadline_text') THEN
        ALTER TABLE public.sales ADD COLUMN delivery_deadline_text TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='product_name_snapshot') THEN
        ALTER TABLE public.sales ADD COLUMN product_name_snapshot TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='product_description_snapshot') THEN
        ALTER TABLE public.sales ADD COLUMN product_description_snapshot TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='whatsapp_number_used') THEN
        ALTER TABLE public.sales ADD COLUMN whatsapp_number_used TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='source_channel') THEN
        ALTER TABLE public.sales ADD COLUMN source_channel TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='notes') THEN
        ALTER TABLE public.sales ADD COLUMN notes TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='items') THEN
        ALTER TABLE public.sales ADD COLUMN items JSONB DEFAULT '[]'::jsonb;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='subtotal_cost') THEN
        ALTER TABLE public.sales ADD COLUMN subtotal_cost NUMERIC DEFAULT 0;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='profit_mode') THEN
        ALTER TABLE public.sales ADD COLUMN profit_mode TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='profit_value') THEN
        ALTER TABLE public.sales ADD COLUMN profit_value NUMERIC;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='suggested_sale_price') THEN
        ALTER TABLE public.sales ADD COLUMN suggested_sale_price NUMERIC;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='sales' AND column_name='estimated_profit_margin') THEN
        ALTER TABLE public.sales ADD COLUMN estimated_profit_margin NUMERIC DEFAULT 0;
    END IF;

    -- Update foreign key to CASCADE delete for customers
    IF EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'sales_customer_id_fkey' 
        AND table_name = 'sales'
    ) THEN
        ALTER TABLE public.sales DROP CONSTRAINT sales_customer_id_fkey;
    END IF;
    
    ALTER TABLE public.sales 
    ADD CONSTRAINT sales_customer_id_fkey 
    FOREIGN KEY (customer_id) 
    REFERENCES public.customers(id) 
    ON DELETE CASCADE;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_addresses') THEN
        ALTER TABLE public.customer_addresses 
        DROP CONSTRAINT IF EXISTS customer_addresses_customer_id_fkey;
        
        ALTER TABLE public.customer_addresses 
        ADD CONSTRAINT customer_addresses_customer_id_fkey 
        FOREIGN KEY (customer_id) 
        REFERENCES public.customers(id) 
        ON DELETE CASCADE;
    END IF;

    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'whatsapp_messages') THEN
        ALTER TABLE public.whatsapp_messages 
        DROP CONSTRAINT IF EXISTS whatsapp_messages_customer_id_fkey;
        
        ALTER TABLE public.whatsapp_messages 
        ADD CONSTRAINT whatsapp_messages_customer_id_fkey 
        FOREIGN KEY (customer_id) 
        REFERENCES public.customers(id) 
        ON DELETE CASCADE;
    END IF;

    -- Ensure customer_addresses also CASCADE delete
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'customer_addresses') THEN
        IF EXISTS (
            SELECT 1 
            FROM information_schema.table_constraints 
            WHERE constraint_name = 'customer_addresses_customer_id_fkey' 
            AND table_name = 'customer_addresses'
        ) THEN
            ALTER TABLE public.customer_addresses DROP CONSTRAINT customer_addresses_customer_id_fkey;
        END IF;
        
        ALTER TABLE public.customer_addresses 
        ADD CONSTRAINT customer_addresses_customer_id_fkey 
        FOREIGN KEY (customer_id) 
        REFERENCES public.customers(id) 
        ON DELETE CASCADE;
    END IF;
    
    -- Products
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='product_type') THEN
        ALTER TABLE public.products ADD COLUMN product_type TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='products' AND column_name='default_sale_price') THEN
        ALTER TABLE public.products ADD COLUMN default_sale_price NUMERIC;
    END IF;

    -- Store Settings
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='store_settings' AND column_name='pix_key') THEN
        ALTER TABLE public.store_settings ADD COLUMN pix_key TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='store_settings' AND column_name='pix_receiver_name') THEN
        ALTER TABLE public.store_settings ADD COLUMN pix_receiver_name TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='store_settings' AND column_name='pix_receiver_city') THEN
        ALTER TABLE public.store_settings ADD COLUMN pix_receiver_city TEXT;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='store_settings' AND column_name='default_kwh_cost') THEN
        ALTER TABLE public.store_settings ADD COLUMN default_kwh_cost NUMERIC DEFAULT 0.95;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='store_settings' AND column_name='default_profit_margin') THEN
        ALTER TABLE public.store_settings ADD COLUMN default_profit_margin NUMERIC DEFAULT 100;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='store_settings' AND column_name='default_production_deadline_days') THEN
        ALTER TABLE public.store_settings ADD COLUMN default_production_deadline_days INTEGER DEFAULT 3;
    END IF;
END $$;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_customers_cpf ON public.customers(cpf);
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON public.sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_sale_number ON public.sales(sale_number);
CREATE INDEX IF NOT EXISTS idx_products_slug ON public.products(slug);
CREATE INDEX IF NOT EXISTS idx_coupons_code ON public.coupons(code);

-- Default Store Settings
INSERT INTO public.store_settings (id, store_name, pix_key, pix_receiver_name, pix_receiver_city)
VALUES ('00000000-0000-0000-0000-000000000000', 'Minha Loja 3D', 'seu-pix@email.com', 'Nome do Recebedor', 'Cidade')
ON CONFLICT (id) DO NOTHING;
