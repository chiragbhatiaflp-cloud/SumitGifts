-- ==========================================================================
-- Sumit Gifts — Idempotent Migration: Orders, Order Items, Profiles, Products,
-- Shop Settings, RLS, Grants & PostgREST Schema Reload
-- Safe to run multiple times without deleting existing data.
-- ==========================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Profiles Table
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  full_name TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Server-side Admin Verification:
-- Verified via Supabase Auth JWT email (chiragbhatiaflp@gmail.com) AND/OR admin role in profiles.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    LOWER(COALESCE(auth.jwt() ->> 'email', '')) = 'chiragbhatiaflp@gmail.com'
    OR EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid()
        AND role = 'admin'
        AND LOWER(email) = 'chiragbhatiaflp@gmail.com'
    )
  );
$$;

-- Auto-create profile on signup (and set admin role automatically for chiragbhatiaflp@gmail.com)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    LOWER(NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    CASE WHEN LOWER(NEW.email) = 'chiragbhatiaflp@gmail.com' THEN 'admin' ELSE 'customer' END
  )
  ON CONFLICT (id) DO UPDATE
    SET email = EXCLUDED.email,
        updated_at = NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Prevent customers from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.is_admin() THEN
    IF auth.uid() IS NOT NULL THEN
      RAISE EXCEPTION 'Only an administrator can change user roles.';
    END IF;
  END IF;
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- 2. Products Table
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('Toys', 'Essentials', 'Sports', 'Custom Printing')),
  sub_badge TEXT DEFAULT '',
  price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
  discount_percent INTEGER NOT NULL DEFAULT 0 CHECK (discount_percent >= 0 AND discount_percent <= 95),
  description TEXT NOT NULL DEFAULT '',
  unit_label TEXT NOT NULL DEFAULT '',
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_visible BOOLEAN NOT NULL DEFAULT TRUE,
  photos TEXT[] NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Orders & Order Items Tables
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START 1001;

CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL DEFAULT ('SG-' || nextval('public.order_number_seq')::TEXT),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  customer_name TEXT NOT NULL,
  customer_email TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  shipping_address TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Packed', 'Shipped', 'Delivered', 'Cancelled')),
  payment_method TEXT NOT NULL DEFAULT 'COD' CHECK (payment_method IN ('COD')),
  payment_status TEXT NOT NULL DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Refunded')),
  subtotal NUMERIC(10, 2) NOT NULL DEFAULT 0,
  discount_total NUMERIC(10, 2) NOT NULL DEFAULT 0,
  total NUMERIC(10, 2) NOT NULL DEFAULT 0,
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  unit_price NUMERIC(10, 2) NOT NULL,
  discount_percent INTEGER NOT NULL DEFAULT 0,
  effective_unit_price NUMERIC(10, 2) NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total NUMERIC(10, 2) NOT NULL,
  custom_note TEXT DEFAULT ''
);

-- 4. Shop Settings Table
CREATE TABLE IF NOT EXISTS public.shop_settings (
  id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  shop_name TEXT NOT NULL DEFAULT 'Sumit Gifts',
  tagline TEXT NOT NULL DEFAULT 'GIFTS · GEAR · PRINT',
  announcement_text TEXT NOT NULL DEFAULT 'SAME-DAY CUSTOM PRINTING ON TEES, MUGS & PHOTOS',
  open_hours TEXT NOT NULL DEFAULT 'OPEN DAILY 10 AM – 9 PM',
  phone TEXT NOT NULL DEFAULT '+91 88949 98292',
  address TEXT NOT NULL DEFAULT 'Nagri, Palampur, Himachal Pradesh',
  banner_title TEXT NOT NULL DEFAULT 'Bold Gifts, Play Gear & Custom Prints.',
  banner_subtitle TEXT NOT NULL DEFAULT 'From wooden toys and everyday essentials to Kashmir willow cricket bats, badminton sets, and same-day custom printing on tees, mugs, and photos.',
  banner_image_url TEXT DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shop_settings ENABLE ROW LEVEL SECURITY;

-- Profiles Policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- Products Policies
DROP POLICY IF EXISTS "Public can view visible products" ON public.products;
CREATE POLICY "Public can view visible products"
  ON public.products FOR SELECT
  USING (is_visible = TRUE OR public.is_admin());

DROP POLICY IF EXISTS "Admins can insert products" ON public.products;
CREATE POLICY "Admins can insert products"
  ON public.products FOR INSERT
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can update products" ON public.products;
CREATE POLICY "Admins can update products"
  ON public.products FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Admins can delete products" ON public.products;
CREATE POLICY "Admins can delete products"
  ON public.products FOR DELETE
  USING (public.is_admin());

-- Orders Policies:
-- Customers view ONLY their own orders; Admins view & update ALL orders.
-- Direct INSERT on orders is intentionally blocked so customers cannot set prices or status;
-- all order creation goes through public.create_cod_order(...) RPC.
DROP POLICY IF EXISTS "Users can view own orders" ON public.orders;
CREATE POLICY "Users can view own orders"
  ON public.orders FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

DROP POLICY IF EXISTS "Admins can update orders" ON public.orders;
CREATE POLICY "Admins can update orders"
  ON public.orders FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- Order Items Policies
DROP POLICY IF EXISTS "Users can view own order items" ON public.order_items;
CREATE POLICY "Users can view own order items"
  ON public.order_items FOR SELECT
  USING (
    public.is_admin() OR EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id AND o.user_id = auth.uid()
    )
  );

-- Shop Settings Policies
DROP POLICY IF EXISTS "Public can view shop settings" ON public.shop_settings;
CREATE POLICY "Public can view shop settings"
  ON public.shop_settings FOR SELECT
  USING (TRUE);

DROP POLICY IF EXISTS "Admins can update shop settings" ON public.shop_settings;
CREATE POLICY "Admins can update shop settings"
  ON public.shop_settings FOR UPDATE
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 6. Server-Side COD Order RPC (calculates prices & sets status='New' on server)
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
  v_qty INTEGER;
  v_effective_price NUMERIC(10, 2);
  v_line_total NUMERIC(10, 2);
  v_subtotal NUMERIC(10, 2) := 0;
  v_discount_total NUMERIC(10, 2) := 0;
  v_total NUMERIC(10, 2) := 0;
  v_custom_note TEXT;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Please log in to place an order.';
  END IF;

  IF p_customer_name IS NULL OR LENGTH(TRIM(p_customer_name)) < 2 THEN
    RAISE EXCEPTION 'Please enter your full name.';
  END IF;

  IF p_phone IS NULL OR LENGTH(TRIM(p_phone)) < 8 THEN
    RAISE EXCEPTION 'Please enter a valid phone number.';
  END IF;

  IF p_address IS NULL OR LENGTH(TRIM(p_address)) < 5 THEN
    RAISE EXCEPTION 'Please enter a complete delivery address.';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Your bag is empty.';
  END IF;

  SELECT email INTO v_user_email FROM public.profiles WHERE id = v_user_id;
  IF v_user_email IS NULL THEN
    SELECT email INTO v_user_email FROM auth.users WHERE id = v_user_id;
  END IF;

  INSERT INTO public.orders (
    user_id, customer_name, customer_email, customer_phone,
    shipping_address, status, payment_method, payment_status, notes
  )
  VALUES (
    v_user_id, TRIM(p_customer_name), COALESCE(v_user_email, ''), TRIM(p_phone),
    TRIM(p_address), 'New', 'COD', 'Pending', COALESCE(TRIM(p_notes), '')
  )
  RETURNING id, order_number INTO v_order_id, v_order_number;

  FOR v_item IN SELECT * FROM jsonb_array_elements(p_items)
  LOOP
    v_qty := COALESCE((v_item->>'quantity')::INTEGER, 0);
    IF v_qty <= 0 THEN
      RAISE EXCEPTION 'Invalid quantity for product %.', COALESCE(v_item->>'product_id', 'unknown');
    END IF;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = (v_item->>'product_id') AND is_visible = TRUE
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'Product % is unavailable.', COALESCE(v_item->>'product_id', 'unknown');
    END IF;

    IF v_product.stock < v_qty THEN
      RAISE EXCEPTION 'Insufficient stock for % (available: %).', v_product.name, v_product.stock;
    END IF;

    v_effective_price := ROUND(v_product.price * (100 - COALESCE(v_product.discount_percent, 0)) / 100.0, 2);
    v_line_total := ROUND(v_effective_price * v_qty, 2);
    v_subtotal := v_subtotal + ROUND(v_product.price * v_qty, 2);
    v_discount_total := v_discount_total + ROUND((v_product.price - v_effective_price) * v_qty, 2);
    v_total := v_total + v_line_total;
    v_custom_note := COALESCE(v_item->>'custom_note', '');

    INSERT INTO public.order_items (
      order_id, product_id, product_name, unit_price, discount_percent,
      effective_unit_price, quantity, line_total, custom_note
    )
    VALUES (
      v_order_id, v_product.id, v_product.name, v_product.price, COALESCE(v_product.discount_percent, 0),
      v_effective_price, v_qty, v_line_total, v_custom_note
    );

    UPDATE public.products
    SET stock = stock - v_qty,
        updated_at = NOW()
    WHERE id = v_product.id;
  END LOOP;

  UPDATE public.orders
  SET subtotal = v_subtotal,
      discount_total = v_discount_total,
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
    'total', v_total
  );
END;
$$;

-- 7. Storage Buckets & Policies
INSERT INTO storage.buckets (id, name, public)
VALUES ('product-images', 'product-images', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO storage.buckets (id, name, public)
VALUES ('shop-assets', 'shop-assets', TRUE)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read product images" ON storage.objects;
CREATE POLICY "Public read product images"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('product-images', 'shop-assets'));

DROP POLICY IF EXISTS "Admins upload product/shop images" ON storage.objects;
CREATE POLICY "Admins upload product/shop images"
  ON storage.objects FOR INSERT
  WITH CHECK (bucket_id IN ('product-images', 'shop-assets') AND public.is_admin());

DROP POLICY IF EXISTS "Admins update product/shop images" ON storage.objects;
CREATE POLICY "Admins update product/shop images"
  ON storage.objects FOR UPDATE
  USING (bucket_id IN ('product-images', 'shop-assets') AND public.is_admin());

DROP POLICY IF EXISTS "Admins delete product/shop images" ON storage.objects;
CREATE POLICY "Admins delete product/shop images"
  ON storage.objects FOR DELETE
  USING (bucket_id IN ('product-images', 'shop-assets') AND public.is_admin());

-- 8. Seed Initial Data (safe, non-destructive)
INSERT INTO public.shop_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.products (id, name, category, sub_badge, price, discount_percent, description, unit_label, stock, is_visible, photos)
VALUES
  ('cricket-bat', 'Kashmir Willow Street Bat', 'Sports', 'CRICKET', 1499, 0, 'Full-size scoop profile with thick rubber grip, toe guard, and heavy-tape tennis ball balance.', 'SIZE SH · IN STOCK', 18, TRUE, ARRAY['assets/art/sports-cricket.svg']),
  ('badminton-kit', 'Carbon Twin Racket Kit', 'Sports', 'BADMINTON', 1199, 0, 'Two lightweight graphite-shaft rackets with a 6-pack of nylon shuttlecocks and zippered carry sleeve.', '2 RACKETS + 6 SHUTTLES', 14, TRUE, ARRAY['assets/art/sports-badminton.svg']),
  ('carrom-chess', 'Tournament Carrom & Chess', 'Sports', 'GAMING', 1899, 0, 'Smooth birch-ply 32-inch carrom board with acrylic striker, boric powder, and weighted chess coins.', '32 INCH · IN STOCK', 9, TRUE, ARRAY['assets/art/sports-carrom.svg']),
  ('windup-bot', 'Retro Wind-Up Bot', 'Toys', 'TOYS', 449, 0, 'Classic tin wind-up robot collectible with key-turn walking action.', 'Tin Wind-Up · Ages 3–14', 24, TRUE, ARRAY['assets/art/toys-box.jpg']),
  ('wood-blocks', '60-Pc Wood Blocks', 'Toys', 'TOYS', 699, 0, 'Chunky beechwood building blocks in bright shapes for creative playtime.', 'Chunky Beechwood Set', 15, TRUE, ARRAY['assets/art/toys-box.jpg']),
  ('steel-flask', 'Matte Steel Flask', 'Essentials', 'ESSENTIALS', 599, 0, 'Double-wall insulated stainless steel flask that keeps drinks hot or cold all day.', 'Double-Wall · 500 ml', 22, TRUE, ARRAY['assets/art/essentials.svg']),
  ('dot-journal', 'Dot-Grid Journal', 'Essentials', 'ESSENTIALS', 299, 0, 'Hardcover 160-page dot-grid notebook with thick bleed-resistant paper.', 'Hardcover · 160 Pages', 30, TRUE, ARRAY['assets/art/essentials.svg']),
  ('custom-tee', '240 GSM Custom Cotton Tee', 'Custom Printing', 'PRINT', 399, 0, 'Heavyweight cotton t-shirt with same-day DTF or vinyl custom printing.', 'DTF & Vinyl · XS–3XL', 100, TRUE, ARRAY['assets/art/print-studio.svg']),
  ('custom-mug', '330ml Ceramic & Magic Mug', 'Custom Printing', 'PRINT', 249, 0, 'Glossy ceramic or heat-reveal magic mug printed with your photo or message.', 'Gloss / Magic Finish', 100, TRUE, ARRAY['assets/art/print-studio.svg']),
  ('photo-print', 'Instant 300 GSM Photo Print', 'Custom Printing', 'PRINT', 49, 0, 'Instant lab-grade photo prints from 4x6 to A3, with optional framing.', '4×6 to A3 · Framed', 200, TRUE, ARRAY['assets/art/print-studio.svg'])
ON CONFLICT (id) DO NOTHING;

-- Backfill profiles for any auth.users that signed up before this migration ran
INSERT INTO public.profiles (id, email, role)
SELECT
  id,
  LOWER(email),
  CASE WHEN LOWER(email) = 'chiragbhatiaflp@gmail.com' THEN 'admin' ELSE 'customer' END
FROM auth.users
ON CONFLICT (id) DO UPDATE
  SET role = CASE
    WHEN LOWER(public.profiles.email) = 'chiragbhatiaflp@gmail.com' THEN 'admin'
    ELSE public.profiles.role
  END;

-- 9. Required Grants
GRANT USAGE ON SCHEMA public TO anon, authenticated;
GRANT SELECT ON public.products, public.shop_settings TO anon, authenticated;
GRANT SELECT, UPDATE ON public.profiles TO authenticated;
GRANT SELECT ON public.orders, public.order_items TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.products TO authenticated;
GRANT UPDATE ON public.orders, public.shop_settings TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.order_number_seq TO authenticated;
GRANT EXECUTE ON FUNCTION public.create_cod_order(TEXT, TEXT, TEXT, JSONB, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- 10. Reload PostgREST Schema Cache
NOTIFY pgrst, 'reload schema';
