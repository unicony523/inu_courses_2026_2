-- orders 테이블 토스페이먼츠 연동을 위한 마이그레이션

-- 1. 추가 컬럼 정의
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_name TEXT,
  ADD COLUMN IF NOT EXISTS payment_key TEXT,
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- 2. status 기본값 및 CHECK 제약조건 변경 ('pending' | 'completed' | 'cancelled')
-- 기존 CHECK 제약조건 제거 후 재생성
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT conname 
    FROM pg_constraint 
    WHERE conrelid = 'public.orders'::regclass 
      AND contype = 'c' 
      AND pg_get_constraintdef(oid) LIKE '%status%'
  ) LOOP
    EXECUTE 'ALTER TABLE public.orders DROP CONSTRAINT ' || quote_ident(r.conname);
  END LOOP;
END $$;

ALTER TABLE public.orders
  ALTER COLUMN status SET DEFAULT 'pending',
  ADD CONSTRAINT orders_status_check CHECK (status IN ('pending', 'completed', 'cancelled'));

-- 3. RLS UPDATE 정책 수정 (클라이언트의 직접 UPDATE 차단)
-- DROP UPDATE policy so authenticated/anon cannot update orders directly.
-- 결제 승인 및 상태 변경은 서버 API에서 SUPABASE_SERVICE_ROLE_KEY(RLS 바이패스)로만 수행
DROP POLICY IF EXISTS "Allow users to update own orders" ON public.orders;

-- 4. AGENTS.md 권한 부여 및 RLS 상태 확인
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO anon, authenticated;

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
