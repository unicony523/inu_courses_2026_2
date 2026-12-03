'use client'

import React, { useEffect } from 'react'

interface ConflictModalProps {
  isOpen: boolean
  onClose: () => void
  targetCourseName: string
  conflictingCourseName: string
  targetSchedule?: string | null
  conflictingSchedule?: string | null
}

export default function ConflictModal({
  isOpen,
  onClose,
  targetCourseName,
  conflictingCourseName,
  targetSchedule,
  conflictingSchedule,
}: ConflictModalProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 딤 배경 */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* 모달 본문 */}
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-red-100 overflow-hidden z-10 flex flex-col p-6 animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-start gap-3.5 mb-4">
          <div className="w-10 h-10 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <h3 className="text-base font-bold text-zinc-950">
              시간표 중복 안내
            </h3>
            <p className="text-xs text-zinc-500 mt-0.5">
              이미 담은 교과목과 강의 시간이 겹쳐 장바구니에 담을 수 없습니다.
            </p>
          </div>
        </div>

        {/* 겹치는 교과목 정보 비교 박스 */}
        <div className="bg-red-50/70 border border-red-100 rounded-2xl p-4 flex flex-col gap-3 mb-5">
          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-red-600 uppercase">
              담으려는 과목
            </span>
            <span className="text-xs font-bold text-zinc-900 mt-0.5">
              {targetCourseName}
            </span>
            {targetSchedule && (
              <span className="text-[11px] text-zinc-500 truncate mt-0.5">
                {targetSchedule}
              </span>
            )}
          </div>

          <div className="h-px bg-red-200/60" />

          <div className="flex flex-col">
            <span className="text-[10px] font-semibold text-zinc-500 uppercase">
              기존 장바구니 과목
            </span>
            <span className="text-xs font-bold text-zinc-900 mt-0.5">
              {conflictingCourseName}
            </span>
            {conflictingSchedule && (
              <span className="text-[11px] text-zinc-500 truncate mt-0.5">
                {conflictingSchedule}
              </span>
            )}
          </div>
        </div>

        {/* 확인 버튼 */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 px-5 rounded-2xl bg-[#171717] hover:bg-black text-white text-xs font-semibold transition-all cursor-pointer text-center"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  )
}
