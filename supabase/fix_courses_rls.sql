-- 1. courses 테이블 RLS SELECT 정책 추가 (anon, authenticated 모두 조회 가능)
DROP POLICY IF EXISTS "Allow public read courses" ON public.courses;
CREATE POLICY "Allow public read courses"
  ON public.courses
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- 2. AGENTS.md 규칙: 명시적 GRANT
GRANT SELECT ON TABLE public.courses TO anon, authenticated;
