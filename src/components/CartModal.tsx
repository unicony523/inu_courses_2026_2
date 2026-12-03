'use client'

import React, { useEffect } from 'react'
import { useCart } from '@/context/CartContext'

interface CartModalProps {
  isOpen: boolean
  onClose: () => void
}

export default function CartModal({ isOpen, onClose }: CartModalProps) {
  const { items, removeFromCart, clearCart, totalCount, totalCredits, totalPrice } = useCart()

  // ESC 키로 닫기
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

      {/* 모달 창 */}
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
        {/* 헤더 */}
        <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#171717] text-white flex items-center justify-center shadow-xs">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-zinc-950 tracking-tight">
                  수강신청 장바구니
                </h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-700 font-bold">
                  {totalCount}개
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                담아둔 과목 목록을 확인하고 관리할 수 있습니다.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {totalCount > 0 && (
              <button
                type="button"
                onClick={clearCart}
                className="text-xs text-zinc-400 hover:text-red-600 transition-colors cursor-pointer mr-2 underline"
              >
                전체 비우기
              </button>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-zinc-200/60 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              aria-label="Close modal"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* 본문 리스트 */}
        <div className="p-6 overflow-y-auto space-y-3 flex-1">
          {items.length === 0 ? (
            <div className="py-16 flex flex-col items-center justify-center text-center gap-3">
              <div className="w-14 h-14 rounded-full bg-zinc-100 text-zinc-400 flex items-center justify-center">
                <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <p className="text-sm font-semibold text-zinc-700">장바구니가 비어 있습니다.</p>
              <p className="text-xs text-zinc-400 max-w-xs">
                원하는 교과목 카드 하단의 &apos;장바구니 담기&apos; 버튼을 눌러 과목을 추가해 보세요.
              </p>
            </div>
          ) : (
            items.map(({ course }) => (
              <div
                key={course.순번}
                className="bg-zinc-50 hover:bg-zinc-100/70 rounded-2xl p-4 border border-zinc-200/70 transition-all flex items-center justify-between gap-4"
              >
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white border border-zinc-200 text-zinc-600">
                      {course.이수영역 || course.이수구분}
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono">
                      {course.학수번호}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-zinc-950 truncate">
                    {course.교과목명}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-zinc-500 mt-1">
                    <span>담당교수: <strong className="text-zinc-700 font-medium">{course.담당교수 || '미정'}</strong></span>
                    <span>|</span>
                    <span>{course.학점}학점</span>
                    <span>|</span>
                    <span className="font-semibold text-blue-600">
                      {course.수강가격 ? `${Number(course.수강가격).toLocaleString()}원` : '-'}
                    </span>
                  </div>
                  <div className="text-[11px] text-zinc-400 mt-1 truncate">
                    {course['시간표(시간)'] || course['시간표(교시)']}
                  </div>
                </div>

                {/* 삭제 버튼 */}
                <button
                  type="button"
                  onClick={() => removeFromCart(course.순번)}
                  className="p-2 text-zinc-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-colors cursor-pointer shrink-0"
                  title="장바구니에서 삭제"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                </button>
              </div>
            ))
          )}
        </div>

        {/* 푸터: 총 학점, 총 금액 요약 및 닫기 */}
        {items.length > 0 && (
          <div className="p-5 px-6 border-t border-zinc-100 bg-zinc-50/80 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-5 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500">총 강좌:</span>
                <strong className="text-zinc-900 font-bold">{totalCount}과목</strong>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500">총 학점:</span>
                <strong className="text-emerald-600 font-bold">{totalCredits}학점</strong>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-zinc-500">총 수강료:</span>
                <strong className="text-blue-600 font-bold text-sm">
                  {totalPrice.toLocaleString()}원
                </strong>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-[#171717] hover:bg-black text-white text-xs font-semibold transition-all shadow-sm cursor-pointer"
            >
              확인
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
