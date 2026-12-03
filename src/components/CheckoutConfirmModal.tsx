'use client'

import React, { useEffect, useState } from 'react'
import { Course } from '@/types/course'

interface CheckoutConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  courses: Course[]
  totalCredits: number
  totalPrice: number
  onConfirm: () => Promise<void>
}

export default function CheckoutConfirmModal({
  isOpen,
  onClose,
  courses,
  totalCredits,
  totalPrice,
  onConfirm,
}: CheckoutConfirmModalProps) {
  const [loading, setLoading] = useState(false)

  // ESC 키로 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose, loading])

  if (!isOpen) return null

  const handleCheckoutClick = async () => {
    if (loading) return
    setLoading(true)
    try {
      // 모의 결제 (1초 로딩 지연)
      await new Promise((resolve) => setTimeout(resolve, 1000))
      await onConfirm()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 딤 배경 */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={() => {
          if (!loading) onClose()
        }}
      />

      {/* 모달 본문 (검정 테마, 흰 카드, 둥근 모서리 컨셉 유지) */}
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
        {/* 상단 헤더 */}
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#171717] text-white flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h2 className="text-lg font-bold text-zinc-950 tracking-tight">
                수강 신청 및 결제 확인
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5">
                신청할 과목과 결제 금액을 확인해 주세요. (모의 결제)
              </p>
            </div>
          </div>

          {!loading && (
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-zinc-200/60 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        {/* 본문: 신청할 교과목 목록 */}
        <div className="p-6 overflow-y-auto space-y-2.5 flex-1">
          <div className="text-xs font-semibold text-zinc-500 mb-1">
            신청 대상 과목 ({courses.length}과목)
          </div>

          <div className="space-y-2">
            {courses.map((course) => (
              <div
                key={course.순번}
                className="bg-zinc-50/80 rounded-2xl p-3.5 border border-zinc-100 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-zinc-900 truncate">
                    {course.교과목명}
                  </h4>
                  <p className="text-[11px] text-zinc-500 mt-0.5">
                    담당교수: <strong className="font-medium text-zinc-700">{course.담당교수 || '미정'}</strong>
                  </p>
                </div>

                <div className="flex flex-col items-end shrink-0 text-right">
                  <span className="text-xs font-bold text-blue-600">
                    {course.수강가격 ? `${Number(course.수강가격).toLocaleString()}원` : '-'}
                  </span>
                  <span className="text-[10px] text-zinc-400">
                    {course.학점}학점
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* 요약 및 액션 푸터 */}
        <div className="p-5 px-6 border-t border-zinc-100 bg-zinc-50/80 flex flex-col gap-3">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-medium">총 신청 학점</span>
            <span className="text-sm font-bold text-emerald-600">{totalCredits}학점</span>
          </div>

          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500 font-medium">총 결제 예정 금액</span>
            <span className="text-lg font-bold text-blue-600">
              {totalPrice.toLocaleString()}원
            </span>
          </div>

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="flex-1 py-3 px-4 rounded-2xl bg-zinc-200 hover:bg-zinc-300 text-zinc-700 text-xs font-semibold transition-all cursor-pointer text-center disabled:opacity-50"
            >
              취소
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={handleCheckoutClick}
              className="flex-2 py-3 px-4 rounded-2xl bg-[#171717] hover:bg-black text-white text-xs font-semibold transition-all shadow-sm cursor-pointer text-center flex items-center justify-center gap-2 disabled:opacity-75 disabled:cursor-wait active:scale-[0.98]"
            >
              {loading ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                  <span>결제 승인 및 수강 신청 중...</span>
                </>
              ) : (
                <span>결제하고 신청하기</span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
