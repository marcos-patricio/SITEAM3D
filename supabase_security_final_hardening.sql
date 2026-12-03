
-- 1. Habilitar RLS em TODAS as tabelas sensíveis
ALTER TABLE IF EXISTS public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.login_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.pix_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.whatsapp_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_filaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_energy_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product_filaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.filament_prices ENABLE ROW LEVEL SECURITY;

-- 2. Função para verificar se o usuário é o administrador autorizado
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN AS $$
BEGIN
  -- Verifica se o e-mail do usuário autenticado é o autorizado
  RETURN (auth.jwt() ->> 'email') = 'marcos.patricio1998@gmail.com';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 3. Aplicar políticas restritivas baseadas no e-mail do administrador
DO $$ 
DECLARE
    t text;
BEGIN
    FOR t IN SELECT table_name 
             FROM information_schema.tables 
             WHERE table_schema = 'public' 
             AND table_name IN ('sales', 'customers', 'stock_items', 'stock_movements', 'materials', 'coupons', 'login_logs', 'payments', 'pix_charges', 'whatsapp_messages', 'sale_status_history', 'sale_filaments', 'sale_energy_costs', 'sale_costs', 'product_filaments', 'filament_prices')
    LOOP
        -- Remover políticas antigas
        EXECUTE format('DROP POLICY IF EXISTS "Admin only access" ON public.%I', t);
        EXECUTE format('DROP POLICY IF EXISTS "Admins can read login logs" ON public.%I', t);
        
        -- Criar nova política ultra-segura
        EXECUTE format('CREATE POLICY "Strict admin only access" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t);
    END LOOP;
END $$;

-- 4. Garantir que tabelas públicas continuem legíveis, mas apenas editáveis pelo admin
DO $$ 
BEGIN
    -- Products
    DROP POLICY IF EXISTS "Allow admin all products" ON public.products;
    CREATE POLICY "Allow admin all products" ON public.products FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

    -- Categories
    DROP POLICY IF EXISTS "Allow admin all categories" ON public.categories;
    CREATE POLICY "Allow admin all categories" ON public.categories FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

    -- Store Settings
    DROP POLICY IF EXISTS "Allow admin all settings" ON public.store_settings;
    CREATE POLICY "Allow admin all settings" ON public.store_settings FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
    
    -- Product Filters
    DROP POLICY IF EXISTS "Allow admin all filters" ON public.product_filters;
    CREATE POLICY "Allow admin all filters" ON public.product_filters FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
END $$;
