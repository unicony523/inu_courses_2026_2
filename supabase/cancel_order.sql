CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid;
  v_order record;
BEGIN
  -- 1. 로그인 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 해당 주문 조회
  SELECT id, user_id, status
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '해당 주문을 찾을 수 없습니다.';
  END IF;

  -- 3. 본인 주문인지 확인
  IF v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION '본인의 주문만 취소할 수 있습니다.';
  END IF;

  -- 4. completed 상태인지 확인
  IF v_order.status = 'cancelled' THEN
    RAISE EXCEPTION '이미 취소된 주문입니다.';
  ELSIF v_order.status <> 'completed' THEN
    RAISE EXCEPTION '취소할 수 없는 상태의 주문입니다.';
  END IF;

  -- 5. 상태 변경 (status = 'cancelled', cancelled_at = now())
  UPDATE public.orders
  SET status = 'cancelled',
      cancelled_at = now()
  WHERE id = p_order_id;

  RETURN jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'status', 'cancelled',
    'cancelled_at', now()
  );
END;
$$;

-- 권한 설정
REVOKE ALL ON FUNCTION public.cancel_order(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid) TO authenticated;
