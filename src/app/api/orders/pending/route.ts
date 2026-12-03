import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { createClient } from '@/lib/supabase/server'

export async function POST() {
  try {
    // 1. 현재 로그인 사용자 세션 검증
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

    // 2. 사용자의 cart_items 조회 (courses 테이블과 조인)
    const admin = createAdminClient()
    const { data: cartItems, error: cartError } = await admin
      .from('cart_items')
      .select(`
        id,
        user_id,
        course_id,
        courses (*)
      `)
      .eq('user_id', user.id)

    if (cartError) {
      console.error('Error fetching cart_items:', cartError)
      return NextResponse.json(
        { error: '장바구니 조회 중 오류가 발생했습니다.' },
        { status: 500 }
      )
    }

    if (!cartItems || cartItems.length === 0) {
      return NextResponse.json(
        { error: '장바구니가 비어 있습니다.' },
        { status: 400 }
      )
    }

    // 3. 총 학점, 총 가격 계산 및 주문명(order_name) 생성
    let totalCredits = 0
    let totalPrice = 0
    const courses = cartItems.map((ci: any) => ci.courses).filter(Boolean)

    for (const c of courses) {
      totalCredits += Number(c['학점'] || 0)
      totalPrice += Number(c['수강가격'] || 0)
    }

    const firstCourseName = courses[0]?.['교과목명'] || '교과목'
    const orderName =
      courses.length === 1
        ? firstCourseName
        : `${firstCourseName} 외 ${courses.length - 1}건`

    // 고유 주문번호 생성 (ORD-YYYYMMDD-6자리)
    const today = new Date()
    const yyyymmdd = today.toISOString().slice(0, 10).replace(/-/g, '')
    const randomSuffix = Math.random().toString(36).substring(2, 8).toUpperCase()
    const orderNo = `ORD-${yyyymmdd}-${randomSuffix}`

    // 4. orders 테이블에 status='pending' 주문 생성
    const { data: newOrder, error: orderInsertError } = await admin
      .from('orders')
      .insert({
        order_no: orderNo,
        user_id: user.id,
        total_credits: totalCredits,
        total_price: totalPrice,
        item_count: courses.length,
        status: 'pending',
        order_name: orderName,
      })
      .select()
      .single()

    if (orderInsertError || !newOrder) {
      console.error('Error inserting pending order:', orderInsertError)
      return NextResponse.json(
        { error: '주문 생성에 실패했습니다: ' + (orderInsertError?.message || '') },
        { status: 500 }
      )
    }

    // 5. order_items 스냅샷 일괄 삽입
    const orderItemsPayload = courses.map((c: any) => ({
      order_id: newOrder.id,
      course_id: c['순번'],
      course_name: c['교과목명'],
      professor: c['담당교수'] || null,
      이수구분: c['이수구분'] || null,
      이수영역: c['이수영역'] || null,
      시간표: c['시간표(시간)'] || c['시간표(교시)'] || null,
      credits: Number(c['학점'] || 0),
      price: Number(c['수강가격'] || 0),
    }))

    const { error: itemsInsertError } = await admin
      .from('order_items')
      .insert(orderItemsPayload)

    // order_items 저장 실패 시 생성한 order 롤백(삭제)
    if (itemsInsertError) {
      console.error('Error inserting order_items, rolling back order:', itemsInsertError)
      await admin.from('orders').delete().eq('id', newOrder.id)
      return NextResponse.json(
        { error: '주문 상세 항목 저장 실패로 롤백되었습니다.' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      success: true,
      order: {
        id: newOrder.id,
        order_no: newOrder.order_no,
        order_name: newOrder.order_name,
        total_credits: newOrder.total_credits,
        total_price: newOrder.total_price,
        item_count: newOrder.item_count,
        status: newOrder.status,
      },
    })
  } catch (err: any) {
    console.error('Unexpected error in /api/orders/pending:', err)
    return NextResponse.json(
      { error: err.message || '서버 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}
