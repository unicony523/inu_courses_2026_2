import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import OrderDetailClient from '@/components/OrderDetailClient'
import { OrderData } from '@/components/OrdersClientPage'

interface OrderDetailPageProps {
  params: Promise<{ id: string }>
}

export const instant = false

export default async function OrderDetailPage({ params }: OrderDetailPageProps) {
  const { id } = await params
  const supabase = await createClient()

  // 1. 세션 확인 (미로그인 시 메인으로 이동)
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  // 2. 주문 정보 및 주문 교과목 스냅샷 조회
  // 본인 주문이 아니거나 없는 주문이면 /orders로 redirect
  const { data: order, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (*)
    `)
    .eq('id', id)
    .maybeSingle()

  if (error || !order) {
    redirect('/orders')
  }

  // 본인 주문이 아닌 경우에도 /orders로 redirect
  if (order.user_id !== user.id) {
    redirect('/orders')
  }

  return <OrderDetailClient initialOrder={order as OrderData} />
}
