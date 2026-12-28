-- ==========================================================================
-- Sumit Gifts — Admin Portal Upgrade Migration (Non-Destructive)
-- Adds sections, featured products, order print designs, website content,
-- colours, shop open/closed, delivery charge, and updated order statuses.
-- ==========================================================================

-- 1. Sections Table (Toys, Essentials, Sports, Custom Printing + custom)
CREATE TABLE IF NOT EXISTS public.sections (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.sections (id, name, slug, sort_order, is_visible)
VALUES
  ('toys', 'Toys', 'toys', 1, TRUE),
  ('essentials', 'Essentials', 'essentials', 2, TRUE),
  ('sports', 'Sports', 'sports', 3, TRUE),
  ('custom-printing', 'Custom Printing', 'custom-printing', 4, TRUE)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.sections ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public can view visible sections" ON public.sections;
CREATE POLICY "Public can view visible sections"
  ON public.sections FOR SELECT
  USING (is_visible = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert sections" ON public.sections;
CREATE POLICY "Admins can insert sections"
  ON public.sections FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update sections" ON public.sections;
CREATE POLICY "Admins can update sections"
  ON public.sections FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete sections" ON public.sections;
CREATE POLICY "Admins can delete sections"
  ON public.sections FOR DELETE
  USING (public.is_admin());

-- 2. Products Enhancements (featured, section_id, flexible category)
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS section_id TEXT REFERENCES public.sections(id) ON DELETE SET NULL;

-- Drop old rigid category CHECK constraint so new/renamed sections work
ALTER TABLE public.products DROP CONSTRAINT IF EXISTS products_category_check;

UPDATE public.products
SET section_id = CASE
  WHEN LOWER(category) = 'toys' THEN 'toys'
  WHEN LOWER(category) = 'essentials' THEN 'essentials'
  WHEN LOWER(category) = 'sports' THEN 'sports'
  WHEN LOWER(category) LIKE '%print%' THEN 'custom-printing'
  ELSE section_id
END
WHERE section_id IS NULL;

-- 3. Orders & Order Items Enhancements
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(10, 2) NOT NULL DEFAULT 0;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS design_url TEXT DEFAULT '';

-- Migrate any 'New' orders to 'Pending' safely and update status CHECK constraint
ALTER TABLE public.orders DROP CONSTRAINT IF EXISTS orders_status_check;
UPDATE public.orders SET status = 'Pending' WHERE status = 'New';
ALTER TABLE public.orders ALTER COLUMN status SET DEFAULT 'Pending';
ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('Pending', 'Confirmed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'));

-- 4. Shop Settings Enhancements (Website Content, Colours, Open/Closed, Delivery Charge)
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '';
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS email TEXT DEFAULT 'sumitgifts.nagri@gmail.com';
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS offers_text TEXT DEFAULT 'Free Gift Wrapping on Every Order · 30-Min Photo Prints';
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS footer_text TEXT DEFAULT 'Sumit Gift Centre · Nagri, Palampur · Open Daily 10 AM – 9 PM';
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS headings_json JSONB NOT NULL DEFAULT '{"departments":"Four Chunky Departments","sports":"Cricket Bats, Badminton & Match Gear","toys":"Toys Built for Playtime","essentials":"Everyday Gift Essentials","printing":"Custom Print Studio"}'::jsonb;
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS accent_color TEXT DEFAULT '#ffe135';
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS primary_color TEXT DEFAULT '#1e40af';
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS bg_color TEXT DEFAULT '#ffffff';
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS is_shop_open BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE public.shop_settings ADD COLUMN IF NOT EXISTS delivery_charge NUMERIC(10, 2) NOT NULL DEFAULT 0;

-- 5. Update create_cod_order RPC (checks is_shop_open, adds delivery_charge, saves design_url, status = 'Pending')
CREATE OR REPLACE FUNCTION public.create_cod_order(
  p_customer_name TEXT,
  p_phone TEXT,
  p_address TEXT,
  p_items JSONB,
  p_notes TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_user_email TEXT;
  v_order_id UUID;
  v_order_number TEXT;
  v_item JSONB;
  v_product public.products%ROWTYPE;
  v_settings public.shop_settings%ROWTYPE;
  v_qty INTEGER;
  v_effective_price NUMERIC(10, 2);
  v_line_total NUMERIC(10, 2);
  v_subtotal NUMERIC(10, 2) := 0;
  v_discount_total NUMERIC(10, 2) := 0;
  v_delivery NUMERIC(10, 2) := 0;
  v_total NUMERIC(10, 2) := 0;
  v_custom_note TEXT;
  v_design_url TEXT;
BEGIN
  IF v_user_id IS NULL THEN RAISE EXCEPTION 'Please log in to place an order.'; END IF;

  SELECT * INTO v_settings FROM public.shop_settings WHERE id = 1;
  IF FOUND AND v_settings.is_shop_open = FALSE THEN
    RAISE EXCEPTION 'The shop is currently closed for online orders. Please check back soon.';
  END IF;
  v_delivery := COALESCE(v_settings.delivery_charge, 0);

  IF p_customer_name IS NULL OR LENGTH(TRIM(p_customer_name)) < 2 THEN RAISE EXCEPTION 'Please enter your full name.'; END IF;
  IF p_phone IS NULL OR LENGTH(TRIM(p_phone)) < 8 THEN RAISE EXCEPTION 'Please enter a valid phone number.'; END IF;
  IF p_address IS NULL OR LENGTH(TRIM(p_address)) < 5 THEN RAISE EXCEPTION 'Please enter a complete delivery address.'; END IF;
  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN RAISE EXCEPTION 'Your bag is empty.'; END IF;

  SELECT email INTO v_user_email FROM public.profiles WHERE id = v_user_id;
  IF v_user_email IS NULL THEN SELECT email INTO v_user_email FROM auth.users WHERE id = v_user_id; END IF;

  INSERT INTO public.orders (
    user_id, customer_name, customer_email, customer_phone,
    shipping_address, status, payment_method, payment_status, delivery_charge, notes
  )
  VALUES (
    v_user_id, TRIM(p_customer_name), COALESCE(v_user_email, ''), TRIM(p_phone),
    TRIM(p_address), 'Pending', 'COD', 'Pending', v_delivery, COALESCE(TRIM(p_notes), '')
  )
  RETURNING id, order_number INTO v_order_id, v_order_number;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);
    IF v_qty <= 0 THEN RAISE EXCEPTION 'Invalid quantity for product %.', COALESCE(v_item->>'product_id', 'unknown'); END IF;

    SELECT * INTO v_product FROM public.products WHERE id = (v_item->>'product_id') AND is_visible = TRUE FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Product % is unavailable.', COALESCE(v_item->>'product_id', 'unknown'); END IF;
    IF v_product.stock < v_qty THEN RAISE EXCEPTION 'Insufficient stock for % (available: %).', v_product.name, v_product.stock; END IF;

    v_effective_price := ROUND(v_product.price * (100 - COALESCE(v_product.discount_percent, 0)) / 100.0, 2);
    v_line_total := ROUND(v_effective_price * v_qty, 2);
    v_subtotal := v_subtotal + ROUND(v_product.price * v_qty, 2);
    v_discount_total := v_discount_total + ROUND((v_product.price - v_effective_price) * v_qty, 2);
    v_total := v_total + v_line_total;
    v_custom_note := COALESCE(v_item->>'custom_note', '');
    v_design_url := COALESCE(v_item->>'design_url', '');

    INSERT INTO public.order_items (
      order_id, product_id, product_name, unit_price, discount_percent,
      effective_unit_price, quantity, line_total, custom_note, design_url
    )
    VALUES (
      v_order_id, v_product.id, v_product.name, v_product.price, COALESCE(v_product.discount_percent, 0),
      v_effective_price, v_qty, v_line_total, v_custom_note, v_design_url
    );

    UPDATE public.products SET stock = stock - v_qty, updated_at = NOW() WHERE id = v_product.id;
  END LOOP;

  v_total := v_total + v_delivery;

  UPDATE public.orders
  SET subtotal = v_subtotal,
      discount_total = v_discount_total,
      delivery_charge = v_delivery,
      total = v_total,
      updated_at = NOW()
  WHERE id = v_order_id;

  UPDATE public.profiles
  SET full_name = COALESCE(NULLIF(TRIM(p_customer_name), ''), full_name),
      phone = COALESCE(NULLIF(TRIM(p_phone), ''), phone),
      updated_at = NOW()
  WHERE id = v_user_id;

  RETURN jsonb_build_object(
    'order_id', v_order_id,
    'order_number', v_order_number,
    'subtotal', v_subtotal,
    'discount_total', v_discount_total,
    'delivery_charge', v_delivery,
    'total', v_total
  );
END;
$$;

-- 6. Storage Bucket for Customer Print Designs
INSERT INTO storage.buckets (id, name, public)
VALUES ('print-designs', 'print-designs', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read print designs" ON storage.objects;
CREATE POLICY "Public read print designs"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'print-designs');

DROP POLICY IF EXISTS "Authenticated users upload print designs" ON storage.objects;
CREATE POLICY "Authenticated users upload print designs"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id = 'print-designs' AND auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "Admins manage print designs" ON storage.objects;
CREATE POLICY "Admins manage print designs"
  ON storage.objects FOR DELETE
  USING (bucket_id = 'print-designs' AND public.is_admin());

-- 7. Grants & Schema Reload
GRANT SELECT ON public.sections TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.sections TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_cod_order(TEXT, TEXT, TEXT, JSONB, TEXT) TO authenticated;

NOTIFY pgrst, 'reload schema';
