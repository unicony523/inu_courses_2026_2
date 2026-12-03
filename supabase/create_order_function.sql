-- 장바구니를 주문으로 변환하는 단일 트랜잭션 함수
CREATE OR REPLACE FUNCTION public.create_order_from_cart()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order_id UUID;
  v_order_no TEXT;
  v_total_credits INT4 := 0;
  v_total_price INT8 := 0;
  v_item_count INT4 := 0;
  v_cart_count INT4;
  v_random_suffix TEXT;
  v_conflict_course_name TEXT;
  rec RECORD;
BEGIN
  -- 1. 현재 로그인 사용자 확인 (auth.uid())
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요한 작업입니다.';
  END IF;

  -- 2. 장바구니에 담긴 항목 개수 확인
  SELECT COUNT(*) INTO v_cart_count
  FROM public.cart_items
  WHERE user_id = v_user_id;

  IF v_cart_count = 0 THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  -- 3. 이미 completed 상태로 주문한 교과목이 장바구니에 포함되어 있는지 검사
  SELECT c.교과목명 INTO v_conflict_course_name
  FROM public.cart_items ci
  JOIN public.order_items oi ON oi.course_id = ci.course_id
  JOIN public.orders o ON o.id = oi.order_id
  JOIN public.courses c ON c.순번 = ci.course_id
  WHERE ci.user_id = v_user_id
    AND o.user_id = v_user_id
    AND o.status = 'completed'
  LIMIT 1;

  IF v_conflict_course_name IS NOT NULL THEN
    RAISE EXCEPTION '이미 수강신청(주문) 완료된 교과목이 장바구니에 포함되어 있습니다: %', v_conflict_course_name;
  END IF;

  -- 4. 장바구니 항목 집계 (총 학점, 총 가격, 과목 수)
  SELECT 
    COALESCE(SUM(c.학점), 0)::INT4,
    COALESCE(SUM(c.수강가격), 0)::INT8,
    COUNT(*)::INT4
  INTO v_total_credits, v_total_price, v_item_count
  FROM public.cart_items ci
  JOIN public.courses c ON c.순번 = ci.course_id
  WHERE ci.user_id = v_user_id;

  -- 5. 고유 주문번호 생성 (ORD-YYYYMMDD-6자리 랜덤 대문자/숫자)
  SELECT upper(substring(md5(random()::text || clock_timestamp()::text) from 1 for 6))
  INTO v_random_suffix;

  v_order_no := 'ORD-' || to_char(now(), 'YYYYMMDD') || '-' || v_random_suffix;

  -- 6. orders 테이블에 1건 삽입
  INSERT INTO public.orders (
    order_no,
    user_id,
    total_credits,
    total_price,
    item_count,
    status,
    created_at
  ) VALUES (
    v_order_no,
    v_user_id,
    v_total_credits,
    v_total_price,
    v_item_count,
    'completed',
    now()
  )
  RETURNING id INTO v_order_id;

  -- 7. order_items 에 현재 시점의 교과목 정보 스냅샷 복사 저장
  FOR rec IN
    SELECT 
      ci.course_id,
      c.교과목명 AS course_name,
      c.담당교수 AS professor,
      c.이수구분 AS isugu_bun,
      c.이수영역 AS isuyeong_yeok,
      COALESCE(c."시간표(시간)", c."시간표(교시)") AS timetable,
      COALESCE(c.학점, 0)::INT4 AS credits,
      COALESCE(c.수강가격, 0)::INT8 AS price
    FROM public.cart_items ci
    JOIN public.courses c ON c.순번 = ci.course_id
    WHERE ci.user_id = v_user_id
  LOOP
    INSERT INTO public.order_items (
      order_id,
      course_id,
      course_name,
      professor,
      "이수구분",
      "이수영역",
      "시간표",
      credits,
      price
    ) VALUES (
      v_order_id,
      rec.course_id,
      rec.course_name,
      rec.professor,
      rec.isugu_bun,
      rec.isuyeong_yeok,
      rec.timetable,
      rec.credits,
      rec.price
    );
  END LOOP;

  -- 8. 해당 사용자의 cart_items 비우기
  DELETE FROM public.cart_items
  WHERE user_id = v_user_id;

  -- 9. 생성된 order id 와 order_no 반환
  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_no', v_order_no,
    'total_credits', v_total_credits,
    'total_price', v_total_price,
    'item_count', v_item_count
  );
END;
$$;

-- 10. 권한 설정: public search_path 및 authenticated 역할에만 EXECUTE 권한 부여
REVOKE ALL ON FUNCTION public.create_order_from_cart() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order_from_cart() TO authenticated;
