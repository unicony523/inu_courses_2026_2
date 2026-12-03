import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { sendPaymentSuccessEmail } from '@/lib/email'

interface ConfirmRequestBody {
  paymentKey?: string
  orderId?: string
  amount?: number | string
}

export async function POST(req: NextRequest) {
  try {
    // 1. 로그인 사용자 확인 (없으면 401 반환)
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json(
        { error: '로그인이 필요한 작업입니다.' },
        { status: 401 }
      )
    }

    const body = (await req.json()) as ConfirmRequestBody
    const { paymentKey, orderId, amount } = body

    if (!paymentKey || !orderId || amount === undefined) {
      return NextResponse.json(
        { error: '필수 결제 파라미터(paymentKey, orderId, amount)가 누락되었습니다.' },
        { status: 400 }
      )
    }

    const numericAmount = Number(amount)

    // 2. 관리자 클라이언트로 orders에서 orderId 조회 및 유효성 검증
    const admin = createAdminClient()
    const { data: order, error: orderFetchError } = await admin
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .maybeSingle()

    if (orderFetchError || !order) {
      return NextResponse.json(
        { error: '해당 주문을 찾을 수 없습니다.' },
        { status: 400 }
      )
    }

    // 본인 주문 여부 확인
    if (order.user_id !== user.id) {
      return NextResponse.json(
        { error: '본인의 주문만 결제 승인할 수 있습니다.' },
        { status: 400 }
      )
    }

    // 멱등성 처리: 이미 'completed' 상태라면 직전 성공 응답을 그대로 반환 (React StrictMode 중복 호출 대응)
    if (order.status === 'completed') {
      return NextResponse.json({
        success: true,
        orderId,
        orderNo: order.order_no,
        status: 'completed',
        paymentMethod: order.payment_method || '간편결제',
        approvedAt: order.approved_at || order.created_at,
        totalPrice: Number(order.total_price),
      })
    }

    // status가 'pending'인지 확인
    if (order.status !== 'pending') {
      return NextResponse.json(
        { error: `이미 처리되었거나 유효하지 않은 주문 상태입니다. (현재 상태: ${order.status})` },
        { status: 400 }
      )
    }

    // DB의 total_price와 요청된 amount 일치 여부 확인 (금액 위변조 방지)
    if (Number(order.total_price) !== numericAmount) {
      console.error(
        `Amount mismatch detected! DB: ${order.total_price}, Request: ${numericAmount}`
      )
      return NextResponse.json(
        { error: '결제 요청 금액이 주문 금액과 일치하지 않습니다.' },
        { status: 400 }
      )
    }

    // 3. 토스 승인 API 호출
    const tossSecretKey = process.env.TOSS_SECRET_KEY
    if (!tossSecretKey) {
      console.error('TOSS_SECRET_KEY 환경 변수가 누락되었습니다.')
      return NextResponse.json(
        { error: '서버 결제 설정 오류입니다.' },
        { status: 500 }
      )
    }

    const basicAuthToken = Buffer.from(`${tossSecretKey}:`).toString('base64')

    const tossResponse = await fetch(
      'https://api.tosspayments.com/v1/payments/confirm',
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basicAuthToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          paymentKey,
          orderId,
          amount: numericAmount,
        }),
      }
    )

    const tossData = await tossResponse.json()

    // 4. 승인 실패 시
    if (!tossResponse.ok) {
      console.error('Toss Payments confirm failed:', tossData)

      // 주문 status를 'cancelled'로 변경 및 취소 시각 기록
      await admin
        .from('orders')
        .update({
          status: 'cancelled',
          cancelled_at: new Date().toISOString(),
        })
        .eq('id', orderId)

      return NextResponse.json(
        {
          code: tossData.code || 'PAYMENT_FAILED',
          message: tossData.message || '결제 승인에 실패했습니다.',
        },
        { status: tossResponse.status || 400 }
      )
    }

    // 5. 승인 성공 시 orders 업데이트
    const paymentMethod = tossData.method || tossData.type || '간편결제'
    const approvedAt = tossData.approvedAt || new Date().toISOString()

    const { error: updateError } = await admin
      .from('orders')
      .update({
        status: 'completed',
        payment_key: paymentKey,
        payment_method: paymentMethod,
        approved_at: approvedAt,
      })
      .eq('id', orderId)

    if (updateError) {
      console.error('Failed to update order to completed:', updateError)
    }

    // 6. 해당 사용자의 cart_items 전체 삭제
    const { error: cartDeleteError } = await admin
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)

    if (cartDeleteError) {
      console.error('Failed to clear cart_items:', cartDeleteError)
    }

    // 7. 결제 완료 이메일 발송 (비동기 트리거)
    const customerEmail = user.email || ''
    const customerName = user.user_metadata?.full_name || user.email?.split('@')[0] || '수강신청자'
    if (customerEmail) {
      sendPaymentSuccessEmail({
        toEmail: customerEmail,
        customerName,
        orderNo: order.order_no,
        orderName: order.order_name || '수강신청 교과목',
        totalPrice: numericAmount,
        paymentMethod,
        approvedAt,
      }).catch((emailErr) => console.error('Email send background error:', emailErr))
    }

    return NextResponse.json({
      success: true,
      orderId,
      orderNo: order.order_no,
      status: 'completed',
      paymentMethod,
      approvedAt,
      totalPrice: numericAmount,
    })
  } catch (err: any) {
    console.error('Unexpected error in /api/payments/confirm:', err)
    return NextResponse.json(
      { error: err.message || '결제 승인 처리 중 내부 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
