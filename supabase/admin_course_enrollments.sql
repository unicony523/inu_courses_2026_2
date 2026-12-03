-- /admin/enrollments 교과목별 수강 현황 집계 RPC 함수
-- completed 주문의 order_items를 course_id별로 집계하고 교과목 정보 및 신청자 목록을 반환
CREATE OR REPLACE FUNCTION public.get_admin_course_enrollments()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_result jsonb;
BEGIN
  -- 1. 관리자 권한 확인 (is_admin() 보호)
  v_is_admin := public.is_admin();
  IF NOT v_is_admin THEN
    RAISE EXCEPTION '관리자만 접근할 수 있습니다.';
  END IF;

  -- 2. courses 기준 LEFT JOIN (completed 상태인 order_items 및 주문자 정보)
  WITH completed_enrollments AS (
    SELECT
      oi.course_id,
      u.full_name,
      u.email,
      timezone('Asia/Seoul', COALESCE(o.approved_at, o.created_at)) AS enrolled_at
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    LEFT JOIN public.users u ON u.id = o.user_id
    WHERE o.status = 'completed'
  ),
  course_stats AS (
    SELECT
      c."순번" AS id,
      c."순번" AS course_id,
      c."이수구분" AS division,
      c."이수영역" AS area,
      c."교과목명" AS course_name,
      c."담당교수" AS professor,
      c."학점" AS credits,
      COALESCE(c."정원", 0)::int4 AS capacity,
      COUNT(ce.course_id)::int4 AS enrolled_count,
      CASE
        WHEN COALESCE(c."정원", 0) > 0 THEN
          ROUND((COUNT(ce.course_id)::numeric / c."정원"::numeric) * 100, 1)
        ELSE 0
      END AS enrollment_rate,
      COALESCE(
        jsonb_agg(
          jsonb_build_object(
            'name', COALESCE(ce.full_name, '사용자'),
            'email', COALESCE(ce.email, '-'),
            'enrolled_at', to_char(ce.enrolled_at, 'YYYY.MM.DD HH24:MI')
          ) ORDER BY ce.enrolled_at DESC
        ) FILTER (WHERE ce.course_id IS NOT NULL),
        '[]'::jsonb
      ) AS students
    FROM public.courses c
    LEFT JOIN completed_enrollments ce ON ce.course_id = c."순번"
    GROUP BY
      c."순번",
      c."이수구분",
      c."이수영역",
      c."교과목명",
      c."담당교수",
      c."학점",
      c."정원"
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', cs.id,
      'course_id', cs.course_id,
      'division', cs.division,
      'area', cs.area,
      'course_name', cs.course_name,
      'professor', cs.professor,
      'credits', cs.credits,
      'capacity', cs.capacity,
      'enrolled_count', cs.enrolled_count,
      'enrollment_rate', cs.enrollment_rate,
      'students', cs.students
    ) ORDER BY cs.enrolled_count DESC, cs.course_name ASC
  ), '[]'::jsonb)
  INTO v_result
  FROM course_stats cs;

  RETURN v_result;
END;
$$;

-- 권한 부여
GRANT EXECUTE ON FUNCTION public.get_admin_course_enrollments() TO authenticated;
