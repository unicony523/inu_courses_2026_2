import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import AdminEnrollmentsClient, { CourseEnrollmentRow } from '@/components/AdminEnrollmentsClient'

export const instant = false

export default async function AdminEnrollmentsPage() {
  const supabase = await createClient()

  // 1. 세션 확인
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  // 2. is_admin() 보호 RPC 함수 get_admin_course_enrollments 호출
  const { data: enrollments, error } = await supabase.rpc('get_admin_course_enrollments')

  if (error) {
    console.error('Failed to fetch admin course enrollments:', error)
    if (error?.message?.includes('관리자')) {
      redirect('/')
    }
  }

  return (
    <AdminEnrollmentsClient
      initialEnrollments={(enrollments as CourseEnrollmentRow[]) || []}
    />
  )
}
