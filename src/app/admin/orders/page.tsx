import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminOrdersClient, { AdminOrderRow } from '@/components/AdminOrdersClient'

export const instant = false

export default async function AdminOrdersPage() {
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

  // 3. 전체 사용자 orders 조회 (users 조인, order_items 조인, 최신순)
  const { data: orders, error } = await supabase
    .from('orders')
    .select(`
      *,
      users (id, full_name, email),
      order_items (*)
    `)
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching admin orders:', error)
  }

  return <AdminOrdersClient initialOrders={(orders as AdminOrderRow[]) || []} />
}
