import React from 'react'
import { redirect } from 'next/navigation'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import AdminSidebar from '@/components/AdminSidebar'
import UserProfilePopover from '@/components/UserProfilePopover'

export const instant = false

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // 1. 로그인 사용자 확인
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/')
  }

  // 2. users 테이블에서 role 확인
  const { data: dbUser } = await supabase
    .from('users')
    .select('role')
    .eq('id', user.id)
    .maybeSingle()

  if (!dbUser || dbUser.role !== 'admin') {
    redirect('/')
  }

  // 3. 관리자 2차 비밀번호 인증 여부 확인 (쿠키 검증)
  const cookieStore = await cookies()
  const hasPassedPassword = cookieStore.get('admin_auth_passed')?.value === 'true'

  if (!hasPassedPassword) {
    redirect('/?admin_auth=required')
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] p-4 md:p-6 flex flex-col md:flex-row gap-6 font-sans">
      {/* 왼쪽: 다크 어드민 사이드 메뉴 */}
      <div className="shrink-0">
        <AdminSidebar />
      </div>

      {/* 오른쪽 메인 콘텐츠 영역 */}
      <main className="flex-1 flex flex-col gap-6 min-w-0">
        {/* 오른쪽 상단: 관리자 헤더 바 (프로필 팝오버) */}
        <header className="w-full bg-white rounded-3xl p-4 px-6 border border-zinc-200/80 shadow-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-pulse" />
            <span className="text-xs font-bold text-zinc-900 tracking-tight">
              관리자 모드
            </span>
            <span className="text-xs text-zinc-400 hidden sm:inline ml-2">
              시스템 및 수강신청 통합 관리
            </span>
          </div>

          <div className="flex items-center gap-3">
            <UserProfilePopover />
          </div>
        </header>

        {/* 본문 콘텐츠 */}
        <div className="flex-1 min-w-0">
          {children}
        </div>
      </main>
    </div>
  )
}
