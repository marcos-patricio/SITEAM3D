-- Adicionar campos de cupom à tabela de vendas
ALTER TABLE sales
ADD COLUMN IF NOT EXISTS coupon_code text,
ADD COLUMN IF NOT EXISTS discount_amount numeric(10,2) DEFAULT 0;

-- Adicionar índice para busca rápida por CPF em clientes
CREATE INDEX IF NOT EXISTS idx_customers_cpf ON customers(cpf);
