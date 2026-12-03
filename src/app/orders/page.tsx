import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import OrdersClientPage, { OrderData } from '@/components/OrdersClientPage'

export const instant = false

export default async function OrdersPage() {
  const supabase = await createClient()

  // 1. 인증 사용자 확인 (비로그인 시 메인 페이지로 redirect)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  // 2. 주문 내역 및 포함된 교과목 목록 조회 (status in ('completed', 'cancelled'), 최신순)
  const { data: orders, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (*)
    `)
    .eq('user_id', user.id)
    .in('status', ['completed', 'cancelled'])
    .order('created_at', { ascending: false })

  if (error) {
    console.error('Error fetching orders:', error)
  }

  return <OrdersClientPage orders={(orders as OrderData[]) || []} />
}
