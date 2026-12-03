-- /admin 대시보드 통계 집계 함수
CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_admin boolean;
  v_total_revenue int8 := 0;
  v_total_orders_count int4 := 0;
  v_total_users_count int4 := 0;
  v_today_orders_count int4 := 0;
  v_today_revenue int8 := 0;
  v_daily_sales jsonb;
  v_division_credits jsonb;
  v_top_courses jsonb;
  v_recent_orders jsonb;
BEGIN
  -- 1. 관리자 권한 확인 (is_admin() 보호)
  v_is_admin := public.is_admin();
  IF NOT v_is_admin THEN
    RAISE EXCEPTION '관리자만 접근할 수 있습니다.';
  END IF;

  -- 2. 상단 KPI 계산 (status = 'completed' 기준)
  -- 총 매출액, 총 주문 건수
  SELECT 
    COALESCE(SUM(total_price), 0)::int8,
    COUNT(*)::int4
  INTO v_total_revenue, v_total_orders_count
  FROM public.orders
  WHERE status = 'completed';

  -- 총 회원 수 (users)
  SELECT COUNT(*)::int4
  INTO v_total_users_count
  FROM public.users;

  -- 오늘 결제 건수, 오늘 매출액 (한국 시간 'Asia/Seoul' 기준)
  SELECT 
    COUNT(*)::int4,
    COALESCE(SUM(total_price), 0)::int8
  INTO v_today_orders_count, v_today_revenue
  FROM public.orders
  WHERE status = 'completed'
    AND timezone('Asia/Seoul', COALESCE(approved_at, created_at))::date = timezone('Asia/Seoul', now())::date;

  -- 3. 최근 14일 일별 매출 추이 (한국 시간 기준)
  WITH dates AS (
    SELECT generate_series(
      timezone('Asia/Seoul', now())::date - interval '13 days',
      timezone('Asia/Seoul', now())::date,
      interval '1 day'
    )::date AS d
  ),
  daily AS (
    SELECT 
      timezone('Asia/Seoul', COALESCE(approved_at, created_at))::date AS order_date,
      COALESCE(SUM(total_price), 0)::int8 AS amount,
      COUNT(*)::int4 AS count
    FROM public.orders
    WHERE status = 'completed'
      AND timezone('Asia/Seoul', COALESCE(approved_at, created_at))::date >= timezone('Asia/Seoul', now())::date - interval '13 days'
    GROUP BY timezone('Asia/Seoul', COALESCE(approved_at, created_at))::date
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'date', to_char(dates.d, 'MM.DD'),
      'full_date', to_char(dates.d, 'YYYY-MM-DD'),
      'amount', COALESCE(daily.amount, 0),
      'count', COALESCE(daily.count, 0)
    ) ORDER BY dates.d ASC
  ), '[]'::jsonb)
  INTO v_daily_sales
  FROM dates
  LEFT JOIN daily ON daily.order_date = dates.d;

  -- 4. 이수구분별 신청 학점 비율 (completed 주문의 order_items 기준)
  WITH div_data AS (
    SELECT 
      COALESCE(oi."이수구분", '기타') AS division,
      COALESCE(SUM(oi.credits), 0)::int4 AS total_credits,
      COUNT(*)::int4 AS course_count
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE o.status = 'completed'
    GROUP BY COALESCE(oi."이수구분", '기타')
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'division', div_data.division,
      'credits', div_data.total_credits,
      'count', div_data.course_count
    ) ORDER BY div_data.total_credits DESC
  ), '[]'::jsonb)
  INTO v_division_credits
  FROM div_data;

  -- 5. 인기 교과목 TOP 5 (completed 주문의 order_items 기준 신청 건수 순)
  WITH top5 AS (
    SELECT 
      oi.course_name,
      COALESCE(oi.professor, '미정') AS professor,
      COUNT(*)::int4 AS enroll_count,
      COALESCE(SUM(oi.price), 0)::int8 AS total_price
    FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE o.status = 'completed'
    GROUP BY oi.course_name, COALESCE(oi.professor, '미정')
    ORDER BY enroll_count DESC, oi.course_name ASC
    LIMIT 5
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'course_name', top5.course_name,
      'professor', top5.professor,
      'enroll_count', top5.enroll_count,
      'total_price', top5.total_price
    )
  ), '[]'::jsonb)
  INTO v_top_courses
  FROM top5;

  -- 6. 최근 주문 5건 (주문번호 앞 8자리, 결제자, 금액, 상태, 일시)
  WITH recents AS (
    SELECT 
      o.id,
      o.order_no,
      SUBSTRING(o.order_no FROM 1 FOR 8) AS short_order_no,
      COALESCE(u.full_name, u.email, '사용자') AS customer_name,
      u.email AS customer_email,
      o.total_price,
      o.status,
      timezone('Asia/Seoul', COALESCE(o.approved_at, o.created_at)) AS order_time,
      o.created_at
    FROM public.orders o
    LEFT JOIN public.users u ON u.id = o.user_id
    WHERE o.status IN ('completed', 'cancelled')
    ORDER BY o.created_at DESC
    LIMIT 5
  )
  SELECT COALESCE(jsonb_agg(
    jsonb_build_object(
      'id', recents.id,
      'order_no', recents.order_no,
      'short_order_no', recents.short_order_no,
      'customer_name', recents.customer_name,
      'customer_email', recents.customer_email,
      'total_price', recents.total_price,
      'status', recents.status,
      'order_time', to_char(recents.order_time, 'YYYY.MM.DD HH24:MI')
    )
  ), '[]'::jsonb)
  INTO v_recent_orders
  FROM recents;

  -- 7. 단일 JSON 객체 반환
  RETURN jsonb_build_object(
    'kpi', jsonb_build_object(
      'total_revenue', v_total_revenue,
      'total_orders_count', v_total_orders_count,
      'total_users_count', v_total_users_count,
      'today_orders_count', v_today_orders_count,
      'today_revenue', v_today_revenue
    ),
    'daily_sales', v_daily_sales,
    'division_credits', v_division_credits,
    'top_courses', v_top_courses,
    'recent_orders', v_recent_orders
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO authenticated;
