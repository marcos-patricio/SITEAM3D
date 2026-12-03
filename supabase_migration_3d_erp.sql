-- Migração para o Módulo ERP de Impressão 3D

-- 1. Atualizar tabela products existente
ALTER TABLE products
ADD COLUMN IF NOT EXISTS product_type text DEFAULT 'standard' CHECK (product_type IN ('standard', 'custom')),
ADD COLUMN IF NOT EXISTS sku text,
ADD COLUMN IF NOT EXISTS short_description text,
ADD COLUMN IF NOT EXISTS default_sale_price numeric(10,2),
ADD COLUMN IF NOT EXISTS suggested_profit_mode text CHECK (suggested_profit_mode IN ('percent', 'fixed')),
ADD COLUMN IF NOT EXISTS suggested_profit_value numeric(10,2),
ADD COLUMN IF NOT EXISTS estimated_print_time_minutes integer,
ADD COLUMN IF NOT EXISTS estimated_energy_watts numeric(10,2),
ADD COLUMN IF NOT EXISTS weight_total_grams numeric(10,2),
ADD COLUMN IF NOT EXISTS save_for_future boolean DEFAULT true;

-- 2. Tabela: materials
CREATE TABLE IF NOT EXISTS materials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  material_type text CHECK (material_type IN ('filament', 'packaging', 'label', 'glue', 'accessory', 'other')),
  unit text CHECK (unit IN ('kg', 'g', 'unit', 'meter', 'ml', 'hour', 'kwh')),
  default_unit_cost numeric(10,4),
  description text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 3. Tabela: product_filaments
CREATE TABLE IF NOT EXISTS product_filaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE CASCADE,
  color_name text NOT NULL,
  brand_name text,
  filament_type text,
  estimated_grams numeric(10,2) NOT NULL,
  display_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 4. Tabela: filament_prices
CREATE TABLE IF NOT EXISTS filament_prices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  material_id uuid REFERENCES materials(id) ON DELETE CASCADE,
  color_name text NOT NULL,
  brand_name text,
  filament_type text,
  price_per_kg numeric(10,2) NOT NULL,
  price_per_gram numeric(10,4) NOT NULL,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 5. Tabela: stock_items
CREATE TABLE IF NOT EXISTS stock_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  item_name text NOT NULL,
  stock_type text CHECK (stock_type IN ('product', 'material', 'packaging', 'other')),
  quantity numeric(10,2) NOT NULL DEFAULT 0,
  unit text CHECK (unit IN ('unit', 'g', 'kg', 'meter', 'ml')),
  minimum_quantity numeric(10,2),
  location_note text,
  notes text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 6. Tabela: stock_movements
CREATE TABLE IF NOT EXISTS stock_movements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_item_id uuid REFERENCES stock_items(id) ON DELETE CASCADE,
  movement_type text CHECK (movement_type IN ('in', 'out', 'adjustment')),
  quantity numeric(10,2) NOT NULL,
  reference_type text CHECK (reference_type IN ('sale', 'manual', 'purchase', 'production', 'loss')),
  reference_id uuid,
  note text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

-- 7. Tabela: customers
CREATE TABLE IF NOT EXISTS customers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text,
  name text, -- Adicionado para compatibilidade temporária
  cpf text,
  phone text,
  whatsapp text,
  email text,
  cep text,
  address_street text,
  address_number text,
  address_complement text,
  address_district text,
  address_city text,
  address_state text,
  address_reference text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Garantir que full_name existe e migrar dados de 'name' se necessário
DO $$ 
BEGIN 
  -- Adicionar full_name se não existir
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='customers' AND column_name='full_name') THEN
    ALTER TABLE customers ADD COLUMN full_name text;
  END IF;

  -- Se 'name' existir, copiar para 'full_name' onde estiver nulo
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name='customers' AND column_name='name') THEN
    UPDATE customers SET full_name = name WHERE full_name IS NULL;
  END IF;
END $$;

-- Tornar full_name obrigatório se possível (opcional, dependendo se há dados nulos)
-- ALTER TABLE customers ALTER COLUMN full_name SET NOT NULL;

-- 8. Tabela: customer_addresses
CREATE TABLE IF NOT EXISTS customer_addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id uuid REFERENCES customers(id) ON DELETE CASCADE,
  label text,
  cep text,
  street text,
  number text,
  complement text,
  district text,
  city text,
  state text,
  is_default boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 9. Tabela: sales
CREATE TABLE IF NOT EXISTS sales (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_number text UNIQUE NOT NULL,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  product_id uuid REFERENCES products(id) ON DELETE SET NULL,
  sale_type text CHECK (sale_type IN ('standard_product', 'custom_product')),
  sale_status text CHECK (sale_status IN ('draft', 'quoted', 'awaiting_payment', 'paid', 'in_production', 'shipped', 'completed', 'cancelled')),
  source_channel text CHECK (source_channel IN ('site', 'whatsapp', 'instagram', 'manual', 'other')),
  customer_message_origin text,
  product_name_snapshot text NOT NULL,
  product_description_snapshot text,
  quantity integer DEFAULT 1,
  subtotal_cost numeric(10,2) DEFAULT 0,
  freight_cost numeric(10,2) DEFAULT 0,
  extra_cost numeric(10,2) DEFAULT 0,
  profit_mode text CHECK (profit_mode IN ('percent', 'fixed', 'manual_final_price')),
  profit_value numeric(10,2) DEFAULT 0,
  suggested_sale_price numeric(10,2) DEFAULT 0,
  final_sale_price numeric(10,2) DEFAULT 0,
  estimated_profit_amount numeric(10,2) DEFAULT 0,
  estimated_profit_margin numeric(10,2) DEFAULT 0,
  delivery_deadline_text text,
  internal_notes text,
  customer_notes text,
  whatsapp_number_used text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 10. Tabela: sale_filaments
CREATE TABLE IF NOT EXISTS sale_filaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  color_name text NOT NULL,
  brand_name text,
  filament_type text,
  price_per_kg numeric(10,2) NOT NULL,
  price_per_gram numeric(10,4) NOT NULL,
  grams_used numeric(10,2) NOT NULL,
  total_cost numeric(10,2) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 11. Tabela: sale_costs
CREATE TABLE IF NOT EXISTS sale_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  cost_type text CHECK (cost_type IN ('energy', 'packaging', 'label', 'glue', 'accessory', 'labor', 'freight', 'other')),
  description text NOT NULL,
  quantity numeric(10,2) DEFAULT 1,
  unit_cost numeric(10,2) DEFAULT 0,
  total_cost numeric(10,2) DEFAULT 0,
  metadata_json jsonb,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 12. Tabela: sale_energy_costs
CREATE TABLE IF NOT EXISTS sale_energy_costs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  printer_power_watts numeric(10,2) NOT NULL,
  print_time_minutes integer NOT NULL,
  energy_rate_per_kwh numeric(10,4) NOT NULL,
  consumption_kwh numeric(10,4) NOT NULL,
  total_energy_cost numeric(10,2) NOT NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 13. Tabela: payments
CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  payment_method text CHECK (payment_method IN ('pix', 'cash', 'card', 'transfer', 'other')),
  payment_status text CHECK (payment_status IN ('pending', 'paid', 'failed', 'cancelled', 'refunded')),
  amount numeric(10,2) NOT NULL,
  paid_at timestamptz,
  transaction_reference text,
  proof_file text,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 14. Tabela: pix_charges
CREATE TABLE IF NOT EXISTS pix_charges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  pix_key text NOT NULL,
  receiver_name text,
  receiver_city text,
  amount numeric(10,2) NOT NULL,
  pix_copy_paste_code text NOT NULL,
  qr_code_image_path text,
  expires_at timestamptz,
  status text CHECK (status IN ('generated', 'sent', 'paid', 'expired', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 15. Tabela: whatsapp_messages
CREATE TABLE IF NOT EXISTS whatsapp_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  customer_id uuid REFERENCES customers(id) ON DELETE SET NULL,
  phone_number text NOT NULL,
  message_type text CHECK (message_type IN ('quote', 'payment_request', 'production_update', 'delivery', 'custom')),
  message_text text NOT NULL,
  is_sent boolean DEFAULT false,
  sent_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 16. Tabela: sale_status_history
CREATE TABLE IF NOT EXISTS sale_status_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sale_id uuid REFERENCES sales(id) ON DELETE CASCADE,
  old_status text,
  new_status text NOT NULL,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  note text,
  created_at timestamptz DEFAULT now()
);

-- 17. Atualizar store_settings com novos campos
ALTER TABLE store_settings
ADD COLUMN IF NOT EXISTS default_kwh_cost numeric(10,4) DEFAULT 0.95,
ADD COLUMN IF NOT EXISTS default_profit_margin numeric(10,2) DEFAULT 100,
ADD COLUMN IF NOT EXISTS pix_key text,
ADD COLUMN IF NOT EXISTS pix_receiver_name text,
ADD COLUMN IF NOT EXISTS pix_receiver_city text,
ADD COLUMN IF NOT EXISTS default_production_deadline_days integer DEFAULT 3;
