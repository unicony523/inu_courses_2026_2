-- 1. cart_items 테이블 컬럼 구조 확인
SELECT 
  column_name, 
  data_type, 
  is_nullable, 
  column_default 
FROM information_schema.columns 
WHERE table_name = 'cart_items'
ORDER BY ordinal_position;

-- 2. 제약조건 (PK, FK, UNIQUE) 확인
SELECT 
  tc.constraint_name, 
  tc.constraint_type, 
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu 
  ON tc.constraint_name = kcu.constraint_name
LEFT JOIN information_schema.constraint_column_usage ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'cart_items';

-- 3. RLS 활성화 여부 확인
SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'cart_items';

-- 4. RLS 정책(Policies) 확인
SELECT 
  policyname, 
  cmd, 
  roles, 
  qual, 
  with_check 
FROM pg_policies 
WHERE tablename = 'cart_items';
