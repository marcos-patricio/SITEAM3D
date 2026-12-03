-- =========================================================================
-- AM3D IMPRESSÕES — MIGRAÇÃO UNIFICADA (DESKTOP + MOBILE + ERP + STORAGE)
-- =========================================================================

-- 1. CATEGORIAS: garantir slug único e suporte a imagem de destaque
ALTER TABLE IF EXISTS public.categories
  ADD COLUMN IF NOT EXISTS slug text,
  ADD COLUMN IF NOT EXISTS image_url text;

UPDATE public.categories
SET slug = regexp_replace(lower(translate(name, 'áàãâäéèêëíìîïóòõôöúùûüçÁÀÃÂÄÉÈÊËÍÌÎÏÓÒÕÔÖÚÙÛÜÇ', 'aaaaaeeeeiiiiooooouuuucAAAAAEEEEIIIIOOOOOUUUUC')), '[^a-z0-9]+', '-', 'g')
WHERE slug IS NULL OR slug = '';

-- 2. PRODUTOS: unificação completa (catálogo desktop, mobile, estoque, variações, personalização)
ALTER TABLE IF EXISTS public.products
  ADD COLUMN IF NOT EXISTS sku text,
  ADD COLUMN IF NOT EXISTS full_description text,
  ADD COLUMN IF NOT EXISTS features jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS material text,
  ADD COLUMN IF NOT EXISTS dimensions text,
  ADD COLUMN IF NOT EXISTS weight text,
  ADD COLUMN IF NOT EXISTS production_deadline text,
  ADD COLUMN IF NOT EXISTS promo_price numeric(10, 2),
  ADD COLUMN IF NOT EXISTS previous_price numeric(10, 2),
  ADD COLUMN IF NOT EXISTS on_request boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS colors jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS sizes jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS materials jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS accepts_customization boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS customization_instructions text,
  ADD COLUMN IF NOT EXISTS in_stock boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS stock_quantity integer,
  ADD COLUMN IF NOT EXISTS made_to_order boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS out_of_stock boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_new boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS is_promo boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS "order" integer DEFAULT 0;

-- 3. CUSTO INTERNO DE PRODUTOS (Restrito ao Admin — CustoProduto)
CREATE TABLE IF NOT EXISTS public.product_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid UNIQUE NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  cost numeric(10, 2) NOT NULL DEFAULT 0,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.product_costs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin only product_costs" ON public.product_costs;
CREATE POLICY "Admin only product_costs"
  ON public.product_costs
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 4. ORÇAMENTOS PERSONALIZADOS (Orcamento)
CREATE TABLE IF NOT EXISTS public.quotes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text UNIQUE NOT NULL,
  name text NOT NULL,
  whatsapp text NOT NULL,
  email text,
  category_slug text,
  quantity text DEFAULT '1',
  deadline text,
  description text NOT NULL,
  file_path text,
  file_name text,
  status text NOT NULL DEFAULT 'novo' CHECK (status IN ('novo', 'em análise', 'concluído')),
  admin_notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin only read update delete quotes" ON public.quotes;
CREATE POLICY "Admin only read update delete quotes"
  ON public.quotes
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Public insert quotes" ON public.quotes;
CREATE POLICY "Public insert quotes"
  ON public.quotes
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (length(trim(name)) >= 2 AND length(trim(whatsapp)) >= 8 AND length(trim(description)) >= 10);

-- 5. PORTFÓLIO DE PROJETOS (Projeto)
CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  category text,
  material text,
  image_url text,
  images jsonb DEFAULT '[]'::jsonb,
  "order" integer DEFAULT 0,
  active boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public read active projects" ON public.projects;
CREATE POLICY "Public read active projects"
  ON public.projects
  FOR SELECT
  TO anon, authenticated
  USING (active = true OR public.is_admin());

DROP POLICY IF EXISTS "Admin write projects" ON public.projects;
CREATE POLICY "Admin write projects"
  ON public.projects
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. PEDIDOS ONLINE (Pedido) — calculados e validados no servidor
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text UNIQUE NOT NULL,
  sale_id uuid REFERENCES public.sales(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  customer_whatsapp text NOT NULL,
  customer_email text,
  cep text,
  city text,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  subtotal numeric(10, 2) NOT NULL DEFAULT 0,
  discount_amount numeric(10, 2) NOT NULL DEFAULT 0,
  pix_discount_amount numeric(10, 2) NOT NULL DEFAULT 0,
  coupon_code text,
  delivery_mode text NOT NULL DEFAULT 'sob_consulta' CHECK (delivery_mode IN ('retirada', 'frete_fixo', 'sob_consulta')),
  shipping_cost numeric(10, 2),
  total numeric(10, 2),
  notes text,
  status text NOT NULL DEFAULT 'iniciado pelo site' CHECK (status IN ('iniciado pelo site', 'aguardando confirmação', 'confirmado', 'em produção', 'pronto', 'enviado', 'entregue', 'cancelado')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin only access orders" ON public.orders;
CREATE POLICY "Admin only access orders"
  ON public.orders
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 7. CARRINHOS PERSISTENTES POR SESSÃO
CREATE TABLE IF NOT EXISTS public.carts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id text UNIQUE NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admin only access carts" ON public.carts;
CREATE POLICY "Admin only access carts"
  ON public.carts
  FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 8. CONFIGURAÇÕES DO SITE (Desktop + Mobile + Frete + Contatos)
ALTER TABLE IF EXISTS public.store_settings
  ADD COLUMN IF NOT EXISTS instagram_handle text DEFAULT '@am3dimpressoes',
  ADD COLUMN IF NOT EXISTS contact_email text DEFAULT 'am3dimpressoesofc@gmail.com',
  ADD COLUMN IF NOT EXISTS support_message text DEFAULT 'Olá! Vim pelo site da AM3D Impressões e gostaria de atendimento.',
  ADD COLUMN IF NOT EXISTS mobile_hero_subtitle text DEFAULT 'Peças em impressão 3D sob medida, articulados, decoração e presentes exclusivos.',
  ADD COLUMN IF NOT EXISTS mobile_hero_image_url text,
  ADD COLUMN IF NOT EXISTS mobile_banner_title text DEFAULT 'Tem uma ideia',
  ADD COLUMN IF NOT EXISTS mobile_banner_highlight text DEFAULT 'ou arquivo 3D?',
  ADD COLUMN IF NOT EXISTS mobile_banner_description text DEFAULT 'Envie sua referência, STL ou medida e receba seu orçamento rápido pelo WhatsApp.',
  ADD COLUMN IF NOT EXISTS mobile_banner_image_url text,
  ADD COLUMN IF NOT EXISTS mobile_primary_color text DEFAULT '#ffad47',
  ADD COLUMN IF NOT EXISTS mobile_bg_color text DEFAULT '#121212',
  ADD COLUMN IF NOT EXISTS mobile_card_color text DEFAULT '#1f1f1f',
  ADD COLUMN IF NOT EXISTS desktop_badge_text text DEFAULT 'Impressão 3D Premium',
  ADD COLUMN IF NOT EXISTS desktop_hero_headline text DEFAULT 'Transforme suas',
  ADD COLUMN IF NOT EXISTS desktop_hero_highlight text DEFAULT 'ideias em 3D',
  ADD COLUMN IF NOT EXISTS desktop_hero_subheadline text DEFAULT 'Peças personalizadas, chaveiros, decorações e articulados feitos com impressão 3D de alta precisão.',
  ADD COLUMN IF NOT EXISTS desktop_hero_image_url text,
  ADD COLUMN IF NOT EXISTS pickup_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS pickup_address text DEFAULT 'Joinville, SC — Combinar horário após confirmação',
  ADD COLUMN IF NOT EXISTS fixed_shipping_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS shipping_on_request_enabled boolean DEFAULT true,
  ADD COLUMN IF NOT EXISTS origin_zip text DEFAULT '89200-000',
  ADD COLUMN IF NOT EXISTS extra_shipping_days integer DEFAULT 3;

-- 9. BUCKETS DE STORAGE (images público + quote-files privado)
INSERT INTO storage.buckets (id, name, public)
VALUES ('images', 'images', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('quote-files', 'quote-files', false)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read images bucket" ON storage.objects;
CREATE POLICY "Public read images bucket"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'images');

DROP POLICY IF EXISTS "Admin write images bucket" ON storage.objects;
CREATE POLICY "Admin write images bucket"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'images' AND public.is_admin())
  WITH CHECK (bucket_id = 'images' AND public.is_admin());

DROP POLICY IF EXISTS "Admin read quote-files bucket" ON storage.objects;
CREATE POLICY "Admin read quote-files bucket"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (bucket_id = 'quote-files' AND public.is_admin());
