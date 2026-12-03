-- 1. users 테이블에 role 컬럼 추가
ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user';

-- role CHECK 제약조건 추가 ('user', 'admin')
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN (
    SELECT conname 
    FROM pg_constraint 
    WHERE conrelid = 'public.users'::regclass 
      AND contype = 'c' 
      AND pg_get_constraintdef(oid) LIKE '%role%'
  ) LOOP
    EXECUTE 'ALTER TABLE public.users DROP CONSTRAINT ' || quote_ident(r.conname);
  END LOOP;
END $$;

ALTER TABLE public.users
  ADD CONSTRAINT users_role_check CHECK (role IN ('user', 'admin'));

-- 2. public.is_admin() 함수 정의
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role text;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  SELECT role INTO v_role
  FROM public.users
  WHERE id = auth.uid();

  RETURN (v_role = 'admin');
END;
$$;

-- 함수 실행 권한 설정
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- 3. users 테이블 RLS 정책 갱신
-- 사용자가 자기 role을 스스로 admin으로 바꾸지 못하도록:
-- 일반 유저는 role을 변경할 수 없게 하거나(기존 role 값 유지), 관리자만 role 변경 가능
DROP POLICY IF EXISTS "Allow users to update own profile" ON public.users;
CREATE POLICY "Allow users to update own profile"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (
    public.is_admin() OR (
      auth.uid() = id AND role = (SELECT u.role FROM public.users u WHERE u.id = auth.uid())
    )
  );

-- 관리자 전체 users SELECT 정책 (기존 Allow authenticated read users가 있으나 관리자 명시 정책 보장)
DROP POLICY IF EXISTS "Allow admin full select users" ON public.users;
CREATE POLICY "Allow admin full select users"
  ON public.users
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 4. orders 테이블 관리자 RLS Policy 추가
-- 관리자 전체 SELECT
DROP POLICY IF EXISTS "Allow admin to select all orders" ON public.orders;
CREATE POLICY "Allow admin to select all orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 관리자 UPDATE 허용
DROP POLICY IF EXISTS "Allow admin to update orders" ON public.orders;
CREATE POLICY "Allow admin to update orders"
  ON public.orders
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- 5. order_items 테이블 관리자 RLS Policy 추가
-- 관리자 전체 SELECT
DROP POLICY IF EXISTS "Allow admin to select all order_items" ON public.order_items;
CREATE POLICY "Allow admin to select all order_items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 6. cart_items 테이블 관리자 RLS Policy 추가
-- 관리자 전체 SELECT
DROP POLICY IF EXISTS "Allow admin to select all cart_items" ON public.cart_items;
CREATE POLICY "Allow admin to select all cart_items"
  ON public.cart_items
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- 7. courses 테이블 관리자 INSERT, UPDATE, DELETE RLS Policy 추가
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.courses TO anon, authenticated;
ALTER TABLE public.courses ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow admin to insert courses" ON public.courses;
CREATE POLICY "Allow admin to insert courses"
  ON public.courses
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Allow admin to update courses" ON public.courses;
CREATE POLICY "Allow admin to update courses"
  ON public.courses
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Allow admin to delete courses" ON public.courses;
CREATE POLICY "Allow admin to delete courses"
  ON public.courses
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 8. AGENTS.md 규칙: 모든 대상 테이블에 명시적 GRANT 및 RLS 활성화 확인
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.users TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.orders TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_items TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cart_items TO anon, authenticated;

-- 9. 본인 계정(unicony07@gmail.com)을 admin으로 지정
UPDATE public.users
SET role = 'admin'
WHERE email = 'unicony07@gmail.com';
