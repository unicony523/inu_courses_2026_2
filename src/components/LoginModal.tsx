'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import { useAuth } from '@/context/AuthContext'

interface LoginModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function LoginModal({ isOpen, onClose }: LoginModalProps) {
  const { signInWithGoogle } = useAuth()
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  // ESC 키로 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
      setErrorMsg(null)
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleGoogleClick = async () => {
    try {
      setLoading(true)
      setErrorMsg(null)
      await signInWithGoogle()
    } catch (err: any) {
      setErrorMsg(err.message || 'Google 로그인 중 오류가 발생했습니다.')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 딤 배경 */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* 모달 본문 */}
      <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-zinc-200/90 overflow-hidden z-10 flex flex-col p-7 animate-in fade-in zoom-in-95 duration-150">
        {/* 상단 닫기 버튼 */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
          aria-label="Close"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* 상단 Mascot 이미지 및 헤더 영역 */}
        <div className="flex flex-col items-center text-center pt-2 pb-5">
          <div className="relative w-24 h-24 mb-4 rounded-3xl bg-zinc-50 border border-zinc-100 p-2 shadow-sm flex items-center justify-center overflow-hidden">
            <Image
              src="/Mascot.jpg"
              alt="INU Mascot"
              width={96}
              height={96}
              className="object-contain w-full h-full rounded-2xl"
              priority
            />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-zinc-200 bg-zinc-50 mb-2">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600"></span>
            <span className="text-[11px] font-semibold text-zinc-700">INU 수강신청 서비스</span>
          </div>

          <h2 className="text-xl font-bold text-zinc-950 tracking-tight">
            로그인
          </h2>
          <p className="text-xs text-zinc-500 mt-1 max-w-[220px] leading-relaxed">
            Google 계정으로 간편하게 로그인하고 수강 신청 및 장바구니를 이용해 보세요.
          </p>
        </div>

        {/* 에러 메시지 */}
        {errorMsg && (
          <div className="mb-3 p-2.5 bg-red-50 text-red-600 text-xs rounded-xl border border-red-100 leading-snug">
            {errorMsg}
          </div>
        )}

        {/* 구글 로그인 버튼 */}
        <div className="flex flex-col gap-3 pt-2">
          <button
            type="button"
            onClick={handleGoogleClick}
            disabled={loading}
            className="w-full h-12 px-4 rounded-2xl border border-zinc-200 hover:border-zinc-300 bg-white hover:bg-zinc-50/80 text-zinc-800 text-xs font-semibold shadow-xs hover:shadow-sm transition-all flex items-center justify-center gap-3 cursor-pointer active:scale-[0.98] disabled:opacity-50"
          >
            {loading ? (
              <span className="w-4 h-4 border-2 border-zinc-400 border-t-zinc-900 rounded-full animate-spin"></span>
            ) : (
              <>
                <svg className="w-4 h-4" viewBox="0 0 24 24">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
                <span>Google 계정으로 계속하기</span>
              </>
            )}
          </button>
        </div>

        {/* 하단 약관 안내 */}
        <p className="text-[10px] text-zinc-400 text-center mt-5 leading-normal">
          로그인 시 인천대학교 수강신청 서비스의 이용약관 및 개인정보처리방침에 동의하게 됩니다.
        </p>
      </div>
    </div>
  )
}
