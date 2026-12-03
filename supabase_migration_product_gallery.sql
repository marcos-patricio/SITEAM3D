-- Migration: Add extra_images to products table
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS extra_images TEXT[] DEFAULT '{}';

-- Update RLS policies if necessary (usually not needed if already enabled for the table)
-- COMMENT ON COLUMN public.products.extra_images IS 'Galeria de fotos extras do produto';
