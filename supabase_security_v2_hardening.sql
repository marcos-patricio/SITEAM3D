
-- Script de Endurecimento de Segurança Supabase (V2)
-- Este script restringe o acesso ao banco de dados apenas ao e-mail do administrador autorizado.
-- E-mail do Administrador: marcos.patricio1998@gmail.com

-- 1. Habilitar RLS em TODAS as tabelas (Garantia)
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
ALTER TABLE IF EXISTS public.login_logs ENABLE ROW LEVEL SECURITY;

-- 2. Limpar políticas antigas que permitiam acesso a qualquer usuário autenticado
DO $$ 
DECLARE
    t text;
    p text;
BEGIN
    -- Lista de tabelas para limpar
    FOR t IN SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' LOOP
        FOR p IN SELECT policyname FROM pg_policies WHERE schemaname = 'public' AND tablename = t LOOP
            EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', p, t);
        END LOOP;
    END LOOP;
END $$;

-- 3. Definir função auxiliar para verificar se o usuário é o administrador
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean AS $$
BEGIN
  RETURN (auth.jwt() ->> 'email' = 'marcos.patricio1998@gmail.com');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Políticas para Tabelas PÚBLICAS (Leitura para todos, Escrita apenas Admin)
-- Produtos, Categorias, Filtros, Configurações da Loja
DO $$ 
BEGIN
    -- Products
    CREATE POLICY "Public read products" ON public.products FOR SELECT USING (active = true);
    CREATE POLICY "Admin all products" ON public.products FOR ALL TO authenticated USING (public.is_admin());

    -- Categories
    CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (active = true);
    CREATE POLICY "Admin all categories" ON public.categories FOR ALL TO authenticated USING (public.is_admin());

    -- Store Settings
    CREATE POLICY "Public read settings" ON public.store_settings FOR SELECT USING (true);
    CREATE POLICY "Admin all settings" ON public.store_settings FOR ALL TO authenticated USING (public.is_admin());

    -- Product Filters
    CREATE POLICY "Public read filters" ON public.product_filters FOR SELECT USING (active = true);
    CREATE POLICY "Admin all filters" ON public.product_filters FOR ALL TO authenticated USING (public.is_admin());
END $$;

-- 5. Políticas para Tabelas PRIVADAS (Apenas Admin autorizado)
-- Vendas, Clientes, Estoque, Materiais, Cupons, Logs, Pagamentos
DO $$ 
DECLARE
    t text;
BEGIN
    FOR t IN SELECT table_name 
             FROM information_schema.tables 
             WHERE table_schema = 'public' 
             AND table_name IN ('sales', 'customers', 'stock_items', 'stock_movements', 'materials', 'coupons', 'login_logs', 'payments', 'pix_charges', 'whatsapp_messages', 'sale_status_history', 'sale_filaments', 'sale_energy_costs', 'sale_costs', 'product_filaments', 'filament_prices', 'inventory')
    LOOP
        EXECUTE format('CREATE POLICY "Admin only access" ON public.%I FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin())', t);
    END LOOP;
END $$;

-- 6. Política especial para login_logs (Sistema pode inserir anonimamente)
CREATE POLICY "System can insert login logs" ON public.login_logs FOR INSERT WITH CHECK (true);

-- 7. Recomendação de Segurança no Dashboard do Supabase:
-- - Authentication > Settings > Disable "Allow new users to sign up"
-- - Isso impede que estranhos criem contas no seu projeto, mesmo que não tenham acesso ao admin.
