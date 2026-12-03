'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'
import { createOrderFromCart } from '@/lib/orders'
import TimetableGrid from './TimetableGrid'
import CheckoutConfirmModal from './CheckoutConfirmModal'

interface CartSheetProps {
  isOpen: boolean
  onClose: () => void
}

export default function CartSheet({ isOpen, onClose }: CartSheetProps) {
  const router = useRouter()
  const { showToast } = useToast()
  const {
    cartItems,
    removeFromCart,
    clearCart,
    cartCount,
    totalCredits,
    totalPrice,
    conflictingCourseIds,
    maxCredits,
    refreshCart,
  } = useCart()

  // 상단 탭 상태: 'list' (목록) | 'timetable' (시간표)
  const [activeTab, setActiveTab] = useState<'list' | 'timetable'>('list')
  // 수강 신청 모의 결제 확인 모달 상태
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

  // ESC 키로 닫기
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isConfirmOpen) onClose()
    }
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'hidden'
    }
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = 'unset'
    }
  }, [isOpen, onClose, isConfirmOpen])

  const hasConflict = conflictingCourseIds.size > 0
  const coursesList = cartItems.map((item) => item.course)

  // '수강 신청하기' 클릭 시 /checkout 결제 페이지로 이동
  const handleProceedToCheckout = () => {
    if (cartItems.length === 0 || hasConflict) return
    onClose()
    router.push('/checkout')
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        {/* 딤 배경 */}
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
          onClick={onClose}
        />

        {/* 오른쪽에서 슬라이드되는 드로어 패널 */}
        <div
          className={`fixed top-0 right-0 h-full w-full max-w-lg bg-white shadow-2xl border-l border-zinc-200 z-10 flex flex-col justify-between transition-transform duration-300 ease-out transform ${
            isOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          {/* 1. 상단 헤더: '장바구니' 제목, 담은 과목 수 & 닫기 버튼 */}
          <div className="p-5 px-6 border-b border-zinc-100 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#171717] text-white flex items-center justify-center shadow-xs">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
              </div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold text-zinc-950 tracking-tight">장바구니</h2>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-600 text-white font-bold">
                  {cartCount}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-zinc-100 text-zinc-400 hover:text-zinc-700 transition-colors cursor-pointer"
              aria-label="Close"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* 상단 탭: '목록' vs '시간표' 전환 */}
          <div className="px-6 pt-3 pb-2 border-b border-zinc-100 bg-zinc-50/50 flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('list')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'list'
                  ? 'bg-[#171717] text-white shadow-sm'
                  : 'bg-white text-zinc-600 hover:text-zinc-950 border border-zinc-200 hover:bg-zinc-100/70'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
              <span>목록 보기</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('timetable')}
              className={`flex-1 py-2 px-3 rounded-xl text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                activeTab === 'timetable'
                  ? 'bg-[#171717] text-white shadow-sm'
                  : 'bg-white text-zinc-600 hover:text-zinc-950 border border-zinc-200 hover:bg-zinc-100/70'
              }`}
            >
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
              <span>주간 시간표</span>
            </button>
          </div>

          {/* 시간표 중복 경고 배너 */}
          {hasConflict && activeTab === 'list' && (
            <div className="mx-6 mt-3 p-3 bg-red-50 border border-red-200 rounded-2xl flex items-center gap-2.5 text-xs text-red-700">
              <svg className="w-4 h-4 text-red-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <span className="leading-snug">
                시간표가 겹치는 교과목이 빨간색으로 표시되었습니다.
              </span>
            </div>
          )}

          {/* 2. 본문 영역 */}
          <div className="p-6 overflow-y-auto flex-1 space-y-3">
            {cartItems.length === 0 ? (
              /* 장바구니가 비어 있을 때 */
              <div className="h-full min-h-[360px] flex flex-col items-center justify-center text-center p-6">
                <div className="relative w-28 h-28 mb-4 rounded-3xl bg-zinc-50 border border-zinc-100 p-2 shadow-sm flex items-center justify-center overflow-hidden">
                  <Image
                    src="/Mascot.jpg"
                    alt="INU Mascot"
                    width={112}
                    height={112}
                    className="object-contain w-full h-full rounded-2xl"
                    priority
                  />
                </div>
                <h3 className="text-base font-bold text-zinc-800">
                  담은 교과목이 없습니다
                </h3>
                <p className="text-xs text-zinc-400 mt-1 max-w-[200px] leading-relaxed">
                  강의 카드에서 &apos;장바구니 담기&apos; 버튼을 눌러 수강할 과목을 추가해 보세요.
                </p>
              </div>
            ) : activeTab === 'timetable' ? (
              /* 시간표 탭 */
              <div className="animate-in fade-in duration-150">
                <div className="flex items-center justify-between mb-3 px-1">
                  <span className="text-xs font-bold text-zinc-800">월 ~ 금 (09:00 ~ 18:00)</span>
                  <span className="text-[11px] text-zinc-400">교과목별 고유 색상 블록</span>
                </div>
                <TimetableGrid courses={coursesList} />
              </div>
            ) : (
              /* 목록 탭 */
              <div className="space-y-3 animate-in fade-in duration-150">
                {cartItems.map(({ course }) => {
                  const scheduleText = course['시간표(시간)'] || course['시간표(교시)'] || '시간 미지정'
                  const isConflicting = conflictingCourseIds.has(course.순번)

                  return (
                    <div
                      key={course.순번}
                      className={`rounded-2xl p-4 transition-all flex flex-col gap-2 relative group border ${
                        isConflicting
                          ? 'bg-red-50/70 border-red-300 shadow-sm'
                          : 'bg-white border-zinc-200/90 shadow-xs hover:shadow-sm'
                      }`}
                    >
                      {/* 상단: 구분/영역 뱃지 + 중복 배지 + 삭제(X) 버튼 */}
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                              isConflicting
                                ? 'bg-red-200/80 text-red-800 border border-red-300'
                                : 'bg-zinc-100 text-zinc-600'
                            }`}
                          >
                            {course.이수영역 || course.이수구분}
                          </span>
                          {isConflicting && (
                            <span className="text-[10px] font-bold text-red-600 bg-red-100 px-2 py-0.5 rounded-full border border-red-200 flex items-center gap-1">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse"></span>
                              시간 중복
                            </span>
                          )}
                        </div>

                        <button
                          type="button"
                          onClick={() => removeFromCart(course.순번)}
                          className="p-1 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-100/60 transition-colors cursor-pointer"
                          title="삭제"
                          aria-label="Remove item"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                        </button>
                      </div>

                      {/* 교과목명 & 담당교수 */}
                      <div>
                        <h4
                          className={`text-sm font-bold truncate ${
                            isConflicting ? 'text-red-950 font-extrabold' : 'text-zinc-950'
                          }`}
                          title={course.교과목명}
                        >
                          {course.교과목명}
                        </h4>
                        <p className={`text-xs mt-0.5 ${isConflicting ? 'text-red-700' : 'text-zinc-500'}`}>
                          담당교수: <strong className="font-medium">{course.담당교수 || '미정'}</strong>
                        </p>
                      </div>

                      {/* 시간표 */}
                      <div
                        className={`text-[11px] truncate ${
                          isConflicting ? 'text-red-600 font-semibold' : 'text-zinc-400'
                        }`}
                      >
                        {scheduleText}
                      </div>

                      {/* 하단: 학점 & 수강가격 */}
                      <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-xs">
                        <span className={isConflicting ? 'text-red-800 font-semibold' : 'text-zinc-600 font-medium'}>
                          {course.학점}학점
                        </span>
                        <span className="font-bold text-blue-600">
                          {course.수강가격 ? `${Number(course.수강가격).toLocaleString()}원` : '-'}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* 3. 하단 요약 및 '수강 신청하기' 버튼 영역 */}
          <div className="p-5 px-6 border-t border-zinc-200/80 bg-zinc-50/80 shrink-0 flex flex-col gap-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-medium">
                총 신청 학점 (최대 {maxCredits}학점)
              </span>
              <span className="text-base font-bold text-emerald-600">
                {totalCredits} / {maxCredits}학점
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-zinc-500 font-medium">총 수강료 합계</span>
              <span className="text-lg font-bold text-blue-600">
                {totalPrice.toLocaleString()}원
              </span>
            </div>

            <div className="flex flex-col gap-2 pt-1">
              {/* 메인 '수강 신청하기' 버튼 (/checkout 페이지로 이동) */}
              <button
                type="button"
                disabled={cartItems.length === 0 || hasConflict}
                onClick={handleProceedToCheckout}
                className="w-full py-3 px-4 rounded-2xl bg-[#171717] hover:bg-black text-white text-xs font-semibold transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
              >
                <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span>수강 신청하기 ({cartCount}과목 결제)</span>
              </button>

              <div className="flex items-center gap-2">
                {cartItems.length > 0 && (
                  <button
                    type="button"
                    onClick={clearCart}
                    className="flex-1 py-2.5 px-3 rounded-2xl bg-zinc-200 hover:bg-zinc-300 text-zinc-700 text-xs font-semibold transition-all cursor-pointer text-center"
                  >
                    전체 비우기
                  </button>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className={`py-2.5 px-4 rounded-2xl bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 text-xs font-semibold transition-all cursor-pointer text-center ${
                    cartItems.length > 0 ? 'flex-1' : 'w-full'
                  }`}
                >
                  닫기
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
