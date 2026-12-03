-- Migração para o Módulo de Fila de Produção
-- Adiciona colunas necessárias à tabela sales para gestão avançada de produção e pagamentos

ALTER TABLE sales
ADD COLUMN IF NOT EXISTS production_status text DEFAULT 'novo' CHECK (production_status IN ('novo', 'em_producao', 'produzido', 'pronto_envio', 'enviado', 'finalizado')),
ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pendente' CHECK (payment_status IN ('pago', 'pendente', 'parcial')),
ADD COLUMN IF NOT EXISTS priority text DEFAULT 'normal' CHECK (priority IN ('normal', 'alta', 'urgente')),
ADD COLUMN IF NOT EXISTS production_order_index integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS estimated_completion_date timestamptz;

-- Comentários para documentação
COMMENT ON COLUMN sales.production_status IS 'Status específico da produção do item';
COMMENT ON COLUMN sales.payment_status IS 'Status financeiro simplificado do pedido';
COMMENT ON COLUMN sales.priority IS 'Nível de prioridade na fila de produção';
COMMENT ON COLUMN sales.production_order_index IS 'Índice para reordenação manual da fila';
COMMENT ON COLUMN sales.estimated_completion_date IS 'Data estimada de conclusão da produção';
