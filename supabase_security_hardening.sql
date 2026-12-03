
-- 1. Habilitar RLS em TODAS as tabelas (caso ainda não estejam)
ALTER TABLE IF EXISTS public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_filaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_energy_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_costs ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.stock_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product_filters ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.materials ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.product_filaments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.filament_prices ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.pix_charges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.whatsapp_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.sale_status_history ENABLE ROW LEVEL SECURITY;

-- 2. Remover políticas "Enable access for all" se existirem (limpeza)
-- Nota: O Supabase não permite DROP POLICY IF EXISTS sem o nome exato, 
-- mas as políticas abaixo garantem que apenas usuários autenticados acessem dados sensíveis.

-- 3. Políticas para Tabelas PÚBLICAS (Leitura para todos, Escrita apenas Admin)
-- Produtos, Categorias, Filtros, Configurações da Loja
DO $$ 
BEGIN
    -- Products
    DROP POLICY IF EXISTS "Allow public read products" ON public.products;
    CREATE POLICY "Allow public read products" ON public.products FOR SELECT USING (active = true);
    DROP POLICY IF EXISTS "Allow admin all products" ON public.products;
    CREATE POLICY "Allow admin all products" ON public.products FOR ALL TO authenticated USING (true);

    -- Categories
    DROP POLICY IF EXISTS "Allow public read categories" ON public.categories;
    CREATE POLICY "Allow public read categories" ON public.categories FOR SELECT USING (active = true);
    DROP POLICY IF EXISTS "Allow admin all categories" ON public.categories;
    CREATE POLICY "Allow admin all categories" ON public.categories FOR ALL TO authenticated USING (true);

    -- Store Settings
    DROP POLICY IF EXISTS "Allow public read settings" ON public.store_settings;
    CREATE POLICY "Allow public read settings" ON public.store_settings FOR SELECT USING (true);
    DROP POLICY IF EXISTS "Allow admin all settings" ON public.store_settings;
    CREATE POLICY "Allow admin all settings" ON public.store_settings FOR ALL TO authenticated USING (true);
END $$;

-- 4. Políticas para Tabelas PRIVADAS (Apenas Admin autenticado)
-- Vendas, Clientes, Estoque, Materiais, Cupons, Logs
DO $$ 
DECLARE
    t text;
BEGIN
    FOR t IN SELECT table_name 
             FROM information_schema.tables 
             WHERE table_schema = 'public' 
             AND table_name IN ('sales', 'customers', 'stock_items', 'stock_movements', 'materials', 'coupons', 'login_logs', 'payments', 'pix_charges', 'whatsapp_messages', 'sale_status_history', 'sale_filaments', 'sale_energy_costs', 'sale_costs', 'product_filaments', 'filament_prices')
    LOOP
        EXECUTE format('DROP POLICY IF EXISTS "Admin only access" ON public.%I', t);
        EXECUTE format('CREATE POLICY "Admin only access" ON public.%I FOR ALL TO authenticated USING (true) WITH CHECK (true)', t);
    END LOOP;
END $$;

-- 5. Bloquear acesso anônimo a tabelas sensíveis (Segurança extra)
-- Por padrão, se não houver política de SELECT, o acesso é negado.
-- As políticas acima já restringem o acesso 'ALL' ao role 'authenticated'.

-- 6. Recomendação de Configuração no Dashboard do Supabase:
-- - Vá em Authentication > Settings
-- - Desabilite "Allow new users to sign up" (para que ninguém crie contas admin sozinho)
-- - Habilite "Confirm email" para novos usuários
