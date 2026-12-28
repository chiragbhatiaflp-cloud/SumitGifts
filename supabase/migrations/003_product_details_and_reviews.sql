-- ==========================================================================
-- Sumit Gifts — Migration 003: Product Specifications, Verified Reviews & RLS
-- Safe & non-destructive: run in Supabase SQL Editor.
-- ==========================================================================

-- 1. Add specifications column to public.products (non-destructive)
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS specs JSONB NOT NULL DEFAULT '[]'::jsonb;

-- 2. Product Reviews Table (1 review per user per product, editable)
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  reviewer_name TEXT NOT NULL DEFAULT 'Customer',
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT NOT NULL DEFAULT '',
  photos TEXT[] NOT NULL DEFAULT '{}',
  is_hidden BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, user_id)
);

-- Prevent non-admins from un-hiding a review moderated by admin
CREATE OR REPLACE FUNCTION public.guard_review_moderation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_hidden IS DISTINCT FROM OLD.is_hidden AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only an administrator can moderate review visibility.';
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_review_moderation ON public.product_reviews;
CREATE TRIGGER trg_guard_review_moderation
  BEFORE UPDATE ON public.product_reviews
  FOR EACH ROW EXECUTE FUNCTION public.guard_review_moderation();

-- 3. Enable RLS on product_reviews
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible reviews" ON public.product_reviews;
CREATE POLICY "Public can view visible reviews"
  ON public.product_reviews FOR SELECT
  USING (is_hidden = FALSE OR auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Delivered buyers can insert own review" ON public.product_reviews;
CREATE POLICY "Delivered buyers can insert own review"
  ON public.product_reviews FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
      FROM public.orders o
      JOIN public.order_items oi ON oi.order_id = o.id
      WHERE o.user_id = auth.uid()
        AND o.status = 'Delivered'
        AND oi.product_id = product_reviews.product_id
    )
  );

DROP POLICY IF EXISTS "Buyers can edit own review and admins can moderate" ON public.product_reviews;
CREATE POLICY "Buyers can edit own review and admins can moderate"
  ON public.product_reviews FOR UPDATE
  USING (auth.uid() = user_id OR public.is_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can delete reviews" ON public.product_reviews;
CREATE POLICY "Admins can delete reviews"
  ON public.product_reviews FOR DELETE
  USING (public.is_admin());

-- 4. Storage Bucket for Review Photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('review-photos', 'review-photos', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read review photos" ON storage.objects;
CREATE POLICY "Public read review photos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'review-photos');

DROP POLICY IF EXISTS "Authenticated users upload review photos" ON storage.objects;
CREATE POLICY "Authenticated users upload review photos"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'review-photos' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins delete review photos" ON storage.objects;
CREATE POLICY "Admins delete review photos"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'review-photos' AND public.is_admin());

-- 5. Grants & Schema Reload
GRANT SELECT ON public.product_reviews TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.product_reviews TO authenticated;

NOTIFY pgrst, 'reload schema';
