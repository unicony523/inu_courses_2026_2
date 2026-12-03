import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import AdminUsersClient, { AdminUserRow } from '@/components/AdminUsersClient'

export const instant = false

export default async function AdminUsersPage() {
  const supabase = await createClient()

  // 1. 세션 확인
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  // 2. 관리자 권한 확인
  const { data: dbUser } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (!dbUser || dbUser.role !== 'admin') {
    redirect('/')
  }

  // 3. 전체 사용자 및 주문 데이터 조회
  const admin = createAdminClient()

  // (1) 전체 users 목록 (가입일 최신순)
  const { data: users, error: usersError } = await admin
    .from('users')
    .select('*')
    .order('created_at', { ascending: false })

  if (usersError) {
    console.error('Error fetching users:', usersError)
  }

  // (2) 전체 orders 및 order_items 조회 (회원별 집계 및 모달용)
  const { data: orders, error: ordersError } = await admin
    .from('orders')
    .select(`
      id,
      order_no,
      user_id,
      total_credits,
      total_price,
      item_count,
      status,
      created_at,
      order_items (
        id,
        course_name,
        professor,
        credits,
        price
      )
    `)
    .order('created_at', { ascending: false })

  if (ordersError) {
    console.error('Error fetching orders for users page:', ordersError)
  }

  // (3) 회원별 주문 데이터 매핑 및 통계 계산
  const ordersByUserId: Record<string, any[]> = {}
  if (orders) {
    for (const order of orders) {
      if (!ordersByUserId[order.user_id]) {
        ordersByUserId[order.user_id] = []
      }
      ordersByUserId[order.user_id].push(order)
    }
  }

  const userRows: AdminUserRow[] = (users || []).map((u) => {
    const userOrders = ordersByUserId[u.id] || []
    const completedOrders = userOrders.filter((o) => o.status === 'completed')
    const totalPaid = completedOrders.reduce((sum, o) => sum + (Number(o.total_price) || 0), 0)

    return {
      id: u.id,
      email: u.email,
      full_name: u.full_name,
      avatar_url: u.avatar_url,
      role: u.role || 'user',
      created_at: u.created_at,
      order_count: userOrders.length,
      total_paid_amount: totalPaid,
      orders: userOrders,
    }
  })

  return (
    <AdminUsersClient
      initialUsers={userRows}
      currentAdminId={user.id}
    />
  )
}
