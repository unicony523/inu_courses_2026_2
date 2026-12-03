-- 1. orders 테이블 생성
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  total_credits INT4 NOT NULL,
  total_price INT8 NOT NULL,
  item_count INT4 NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  cancelled_at TIMESTAMPTZ
);

-- 2. order_items 테이블 생성
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.courses("순번"),
  course_name TEXT NOT NULL,
  professor TEXT,
  "이수구분" TEXT,
  "이수영역" TEXT,
  "시간표" TEXT,
  credits INT4 NOT NULL,
  price INT8 NOT NULL
);

-- 3. 인덱스 생성 (user_id, created_at)
CREATE INDEX IF NOT EXISTS idx_orders_user_created ON public.orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items (order_id);

-- 4. AGENTS.md 규칙: 명시적 GRANT 권한 부여
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO anon, authenticated;

-- 5. AGENTS.md 규칙: RLS 활성화
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- 6. RLS Policies
-- orders : 본인 주문(auth.uid() = user_id)만 SELECT, UPDATE (직접 INSERT Policy는 제외)
DROP POLICY IF EXISTS "Allow users to select own orders" ON public.orders;
CREATE POLICY "Allow users to select own orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow users to update own orders" ON public.orders;
CREATE POLICY "Allow users to update own orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- order_items : 본인 주문에 속한 항목만 SELECT (orders 테이블과 조인 확인)
DROP POLICY IF EXISTS "Allow users to select own order items" ON public.order_items;
CREATE POLICY "Allow users to select own order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = order_items.order_id
        AND o.user_id = auth.uid()
    )
  );
