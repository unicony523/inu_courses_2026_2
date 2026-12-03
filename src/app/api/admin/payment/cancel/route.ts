import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

interface CancelRequestBody {
  orderId?: string
  cancelReason?: string
}

export async function POST(req: NextRequest) {
  try {
    // 1. 로그인 사용자 확인 및 관리자 권한(is_admin) 검증
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: '로그인이 필요한 작업입니다.' }, { status: 401 })
    }

    const { data: dbUser } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    if (!dbUser || dbUser.role !== 'admin') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
    }

    const body = (await req.json()) as CancelRequestBody
    const { orderId, cancelReason } = body

    if (!orderId) {
      return NextResponse.json({ error: '주문 ID(orderId)가 필요합니다.' }, { status: 400 })
    }

    if (!cancelReason || !cancelReason.trim()) {
      return NextResponse.json({ error: '환불 사유를 입력해주세요.' }, { status: 400 })
    }

    // 2. orders 테이블에서 payment_key 및 주문 상태 조회
    const admin = createAdminClient()
    const { data: order, error: orderFetchError } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle()

    if (orderFetchError || !order) {
      return NextResponse.json({ error: '해당 주문을 찾을 수 없습니다.' }, { status: 400 })
    }

    if (order.status !== 'completed') {
      return NextResponse.json(
        { error: `결제 완료 상태인 주문만 환불할 수 있습니다. (현재 상태: ${order.status})` },
        { status: 400 }
      )
    }

    const paymentKey = order.payment_key

    // 토스 승인 paymentKey가 존재하는 경우 토스페이먼츠 결제 취소 API 호출
    if (paymentKey) {
      const tossSecretKey = process.env.TOSS_SECRET_KEY
      if (!tossSecretKey) {
        console.error('TOSS_SECRET_KEY 환경 변수가 누락되었습니다.')
        return NextResponse.json({ error: '서버 결제 설정 오류입니다.' }, { status: 500 })
      }

      const basicAuthToken = Buffer.from(`${tossSecretKey}:`).toString('base64')

      const tossResponse = await fetch(
        `https://api.tosspayments.com/v1/payments/${paymentKey}/cancel`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${basicAuthToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            cancelReason: cancelReason.trim(),
          }),
        }
      )

      const tossData = await tossResponse.json()

      if (!tossResponse.ok) {
        console.error('Toss Payments cancel failed:', tossData)
        return NextResponse.json(
          {
            code: tossData.code || 'CANCEL_FAILED',
            message: tossData.message || '토스 결제 취소 처리에 실패했습니다.',
          },
          { status: tossResponse.status || 400 }
        )
      }
    }

    // 3. 성공 시 orders 업데이트: status='cancelled', cancelled_at=now(), cancel_reason 저장
    const nowIso = new Date().toISOString()
    const { data: updatedOrder, error: updateError } = await admin
      .from('orders')
      .update({
        status: 'cancelled',
        cancelled_at: nowIso,
        cancel_reason: cancelReason.trim(),
      })
      .eq('id', orderId)
      .select(`
        *,
        users (id, full_name, email),
        order_items (*)
      `)
      .single()

    if (updateError) {
      console.error('Failed to update order to cancelled:', updateError)
      return NextResponse.json({ error: '주문 상태 변경 중 오류가 발생했습니다.' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      order: updatedOrder,
      message: '환불이 완료되었습니다.',
    })
  } catch (err: any) {
    console.error('Unexpected error in POST /api/admin/payment/cancel:', err)
    return NextResponse.json(
      { error: err.message || '환불 처리 중 내부 서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
