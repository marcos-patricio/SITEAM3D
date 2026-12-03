
-- Adicionar coluna slug à tabela de categorias
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS slug TEXT;

-- Criar índice para busca rápida por slug
CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories(slug);

-- Função para gerar slug a partir do nome (se não existir)
CREATE OR REPLACE FUNCTION generate_category_slugs() RETURNS void AS $$
BEGIN
    UPDATE public.categories 
    SET slug = LOWER(REGEXP_REPLACE(name, '[^a-zA-Z0-9]+', '-', 'g'))
    WHERE slug IS NULL;
END;
$$ LANGUAGE plpgsql;

-- Executar a função
SELECT generate_category_slugs();

-- Tornar slug obrigatório e único (opcional, mas recomendado)
-- ALTER TABLE public.categories ALTER COLUMN slug SET NOT NULL;
-- ALTER TABLE public.categories ADD CONSTRAINT categories_slug_unique UNIQUE (slug);
