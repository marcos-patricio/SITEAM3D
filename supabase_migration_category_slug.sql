-- Add slug column to categories table
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS slug TEXT UNIQUE;

-- Populate slug column for existing categories
UPDATE public.categories SET slug = LOWER(REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(name, ' ', '-'), 'á', 'a'), 'é', 'e'), 'í', 'i'), 'ó', 'o'), 'ú', 'u')) WHERE slug IS NULL;

-- Make slug NOT NULL after populating
ALTER TABLE public.categories ALTER COLUMN slug SET NOT NULL;
