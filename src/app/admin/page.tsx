import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminDashboardClient, { DashboardStatsData } from '@/components/AdminDashboardClient'

export const instant = false

export default async function AdminDashboardPage() {
  const supabase = await createClient()

  // 1. 세션 확인
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  // 2. is_admin() 보호 RPC 함수 get_admin_dashboard_stats 호출
  const { data: stats, error } = await supabase.rpc('get_admin_dashboard_stats')

  if (error || !stats) {
    console.error('Failed to fetch admin dashboard stats:', error)
    // 권한 오류 시 메인 페이지로 redirect
    if (error?.message?.includes('관리자')) {
      redirect('/')
    }
  }

  const defaultStats: DashboardStatsData = {
    kpi: {
      total_revenue: 0,
      total_orders_count: 0,
      total_users_count: 0,
      today_orders_count: 0,
      today_revenue: 0,
    },
    daily_sales: [],
    division_credits: [],
    top_courses: [],
    recent_orders: [],
  }

  return <AdminDashboardClient stats={(stats as DashboardStatsData) || defaultStats} />
}
