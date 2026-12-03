import React from 'react'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { Course } from '@/types/course'
import AdminCoursesClient from '@/components/AdminCoursesClient'

export const instant = false

export default async function AdminCoursesPage() {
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

  // 3. courses 전체 목록 조회 (순번 기준 정렬)
  const { data: courses, error } = await supabase
    .from('courses')
    .select('*')
    .order('순번', { ascending: true })

  if (error) {
    console.error('Error fetching courses for admin:', error)
  }

  return <AdminCoursesClient initialCourses={(courses as Course[]) || []} />
}
