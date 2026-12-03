'use client'

import React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

interface AdminMenuItem {
  title: string
  href: string
  icon: (active: boolean) => React.ReactNode
}

const MENU_ITEMS: AdminMenuItem[] = [
  {
    title: '대시보드',
    href: '/admin',
    icon: (active) => (
      <svg className={`w-4 h-4 ${active ? 'text-white' : 'text-zinc-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
      </svg>
    ),
  },
  {
    title: '교과목 관리',
    href: '/admin/courses',
    icon: (active) => (
      <svg className={`w-4 h-4 ${active ? 'text-white' : 'text-zinc-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
      </svg>
    ),
  },
  {
    title: '주문 관리',
    href: '/admin/orders',
    icon: (active) => (
      <svg className={`w-4 h-4 ${active ? 'text-white' : 'text-zinc-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
      </svg>
    ),
  },
  {
    title: '회원 관리',
    href: '/admin/users',
    icon: (active) => (
      <svg className={`w-4 h-4 ${active ? 'text-white' : 'text-zinc-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
      </svg>
    ),
  },
  {
    title: '수강 현황',
    href: '/admin/enrollments',
    icon: (active) => (
      <svg className={`w-4 h-4 ${active ? 'text-white' : 'text-zinc-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
      </svg>
    ),
  },
]

export default function AdminSidebar() {
  const pathname = usePathname()

  return (
    <aside className="w-64 h-full min-h-[calc(100vh-2rem)] bg-[#171717] text-[#e5e5e5] rounded-3xl p-5 flex flex-col justify-between border border-[#2b2b2b] shadow-2xl select-none sticky top-4">
      <div className="flex flex-col gap-6">
        {/* 상단 관리자 브랜드 헤더 */}
        <div className="flex items-center gap-3 px-2 pt-1 pb-4 border-b border-[#292929]">
          <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center font-black text-xs shadow-sm">
            ADM
          </div>
          <div>
            <h1 className="font-bold text-sm tracking-tight text-white leading-tight">
              관리자 센터
            </h1>
            <span className="text-[10px] text-purple-400 font-medium">
              Admin Workspace
            </span>
          </div>
        </div>

        {/* 네비게이션 메뉴 목록 */}
        <nav className="flex flex-col gap-1.5">
          {MENU_ITEMS.map((item) => {
            const isActive =
              item.href === '/admin'
                ? pathname === '/admin'
                : pathname.startsWith(item.href)

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-purple-600/20 text-purple-300 border border-purple-500/30 shadow-xs'
                    : 'text-zinc-400 hover:text-white hover:bg-white/5'
                }`}
              >
                {item.icon(isActive)}
                <span>{item.title}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      {/* 사이드 메뉴 하단: 사용자 화면으로 링크 */}
      <div className="pt-4 border-t border-[#292929]">
        <Link
          href="/"
          className="flex items-center justify-center gap-2 w-full py-2.5 px-3 rounded-2xl bg-white/5 hover:bg-white/10 text-zinc-300 hover:text-white text-xs font-semibold border border-white/10 transition-all cursor-pointer"
        >
          <svg className="w-4 h-4 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>사용자 화면으로</span>
        </Link>
      </div>
    </aside>
  )
}
