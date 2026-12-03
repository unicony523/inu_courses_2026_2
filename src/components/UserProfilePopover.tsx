'use client'

import React, { useState, useRef, useEffect } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import AdminPasswordModal from '@/components/AdminPasswordModal'

export default function UserProfilePopover() {
  const router = useRouter()
  const { profile, user, isAdmin, signOut } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [isAdminPasswordModalOpen, setIsAdminPasswordModalOpen] = useState(false)
  const popoverRef = useRef<HTMLDivElement>(null)

  // 외부 클릭 시 팝오버 닫기
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
    }
  }, [])

  const avatarUrl = profile?.avatar_url || (user?.user_metadata?.avatar_url as string) || null
  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split('@')[0] || '사용자'
  const email = profile?.email || user?.email || ''

  return (
    <div
      ref={popoverRef}
      className="relative"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >
      {/* 사용자 프로필 사진 버튼 */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-full border border-zinc-200/90 bg-white hover:bg-zinc-50 transition-all cursor-pointer shadow-xs active:scale-95"
        aria-label="User Profile"
      >
        <div className="relative w-8 h-8 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0">
          {avatarUrl ? (
            <Image
              src={avatarUrl}
              alt={displayName}
              width={32}
              height={32}
              className="object-cover w-full h-full"
            />
          ) : (
            <div className="w-full h-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center">
              {displayName.slice(0, 1).toUpperCase()}
            </div>
          )}
        </div>
        <span className="text-xs font-medium text-zinc-800 max-w-[90px] truncate hidden sm:inline">
          {displayName}
        </span>
        <svg
          className={`w-3.5 h-3.5 text-zinc-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* 팝오버 메뉴 (호버 및 클릭 시 노출) */}
      {isOpen && (
        <div className="absolute right-0 top-full pt-1.5 z-50 min-w-[210px] animate-in fade-in slide-in-from-top-1 duration-150">
          <div className="bg-white rounded-2xl shadow-xl border border-zinc-200/90 p-3.5 flex flex-col gap-2">
            {/* 유저 정보 요약 */}
            <div className="flex items-center gap-2.5 pb-2.5 border-b border-zinc-100">
              <div className="relative w-10 h-10 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200 flex items-center justify-center shrink-0">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt={displayName}
                    width={40}
                    height={40}
                    className="object-cover w-full h-full"
                  />
                ) : (
                  <div className="w-full h-full bg-blue-600 text-white text-sm font-bold flex items-center justify-center">
                    {displayName.slice(0, 1).toUpperCase()}
                  </div>
                )}
              </div>
              <div className="flex flex-col min-w-0">
                <span className="text-xs font-bold text-zinc-950 truncate">
                  {displayName}
                </span>
                <span className="text-[10px] text-zinc-400 truncate">
                  {email}
                </span>
              </div>
            </div>

            {/* 주문내역 링크 */}
            <Link
              href="/orders"
              onClick={() => setIsOpen(false)}
              className="w-full py-2 px-3 rounded-xl hover:bg-zinc-100 text-zinc-800 text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            >
              <svg className="w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              <span>주문내역</span>
            </Link>

            {/* 관리자 전용 링크 (클릭 시 2차 비밀번호 확인 모달 팝업) */}
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  setIsAdminPasswordModalOpen(true)
                }}
                className="w-full py-2 px-3 rounded-xl hover:bg-purple-50 text-purple-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
              >
                <svg className="w-4 h-4 text-purple-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span>관리자 페이지</span>
              </button>
            )}

            {/* signout 액션 버튼 */}
            <button
              type="button"
              onClick={async () => {
                setIsOpen(false)
                await signOut()
              }}
              className="w-full py-2 px-3 rounded-xl hover:bg-red-50 text-red-600 hover:text-red-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer text-left"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              <span>Sign out</span>
            </button>
          </div>
        </div>
      )}

      {/* 관리자 2차 비밀번호 확인 모달 */}
      <AdminPasswordModal
        isOpen={isAdminPasswordModalOpen}
        onClose={() => setIsAdminPasswordModalOpen(false)}
        onSuccess={() => {
          setIsAdminPasswordModalOpen(false)
          router.push('/admin')
        }}
      />
    </div>
  )
}
