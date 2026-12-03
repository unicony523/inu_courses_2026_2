'use client'

import React, { useEffect, useState } from 'react'
import { Course } from '@/types/course'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'

interface CourseDetailModalProps {
  course: Course | null
  isOpen: boolean
  onClose: () => void
}

export default function CourseDetailModal({
  course,
  isOpen,
  onClose,
}: CourseDetailModalProps) {
  const { addToCart, isInCart } = useCart()
  const { showToast } = useToast()
  const [adding, setAdding] = useState(false)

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

  if (!isOpen || !course) return null

  const inCart = isInCart(course.순번)

  const handleCartClick = async () => {
    if (inCart || adding) return

    setAdding(true)
    try {
      const result = await addToCart(course)
      if (result.success) {
        showToast(`${course.교과목명}을(를) 장바구니에 담았습니다.`, 'success')
      } else if (result.requireLogin) {
        showToast('로그인이 필요한 기능입니다.', 'info')
      } else if (result.alreadyInCart) {
        showToast(`${course.교과목명}은(는) 이미 장바구니에 담겨 있습니다.`, 'info')
      } else if (result.error) {
        showToast(`장바구니 담기 실패: ${result.error}`, 'error')
      }
    } finally {
      setAdding(false)
    }
  }

  // '이수구분'부터 '원어강의'까지 표시할 필드 정의
  const detailFields: { label: string; key: keyof Course; format?: (v: any) => string }[] = [
    { label: '이수구분', key: '이수구분' },
    { label: '이수영역', key: '이수영역' },
    { label: '학수번호', key: '학수번호' },
    { label: '교과목명', key: '교과목명' },
    { label: '교과목명(영문)', key: '교과목명(영문)' },
    { label: '담당교수', key: '담당교수' },
    { label: '강의실', key: '강의실' },
    { label: '시간표(교시)', key: '시간표(교시)' },
    { label: '시간표(시간)', key: '시간표(시간)' },
    { label: '교시유형', key: '교시유형' },
    {
      label: '수강가격',
      key: '수강가격',
      format: (v) => (v != null ? `${Number(v).toLocaleString()}원` : '-'),
    },
    {
      label: '단가',
      key: '단가',
      format: (v) => (v != null ? `${Number(v).toLocaleString()}원` : '-'),
    },
    { label: '학점', key: '학점', format: (v) => (v != null ? `${v}학점` : '-') },
    { label: '시수', key: '시수', format: (v) => (v != null ? `${v}시간` : '-') },
    { label: '이론', key: '이론', format: (v) => (v != null ? `${v}시간` : '-') },
    { label: '실습', key: '실습', format: (v) => (v != null ? `${v}시간` : '-') },
    { label: '정원', key: '정원', format: (v) => (v != null ? `${v}명` : '-') },
    { label: '수업구분', key: '수업구분' },
    { label: '수업유형', key: '수업유형' },
    { label: '성적평가', key: '성적평가' },
    { label: '원어강의', key: '원어강의' },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* 딤 배경 */}
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />

      {/* 모달 본문 */}
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col max-h-[90vh] animate-in fade-in zoom-in-95 duration-150">
        {/* 헤더 */}
        <div className="p-6 border-b border-zinc-100 flex items-start justify-between bg-zinc-50/50">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-200/80 text-zinc-700 font-semibold">
                {course.이수구분}
              </span>
              {course.이수영역 && (
                <span className="text-xs text-zinc-500 font-medium">
                  {course.이수영역}
                </span>
              )}
            </div>
            <h2 className="text-2xl font-bold text-zinc-950 tracking-tight">
              {course.교과목명}
            </h2>
            {course['교과목명(영문)'] && (
              <p className="text-xs text-zinc-400 font-medium mt-0.5">
                {course['교과목명(영문)']}
              </p>
            )}
          </div>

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

        {/* 바디 (상세 필드 리스트) */}
        <div className="p-6 overflow-y-auto space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {detailFields.map((field) => {
              const rawVal = course[field.key]
              const displayVal = field.format
                ? field.format(rawVal)
                : rawVal !== null && rawVal !== undefined && String(rawVal).trim() !== ''
                ? String(rawVal)
                : '-'

              return (
                <div
                  key={field.key}
                  className="bg-zinc-50/90 rounded-2xl p-3 border border-zinc-100 flex flex-col justify-between"
                >
                  <span className="text-[11px] font-medium text-zinc-400">
                    {field.label}
                  </span>
                  <span className="text-xs font-semibold text-zinc-900 mt-1 break-words">
                    {displayVal}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* 푸터: 닫기 버튼 및 장바구니 담기 버튼 */}
        <div className="p-4 px-6 border-t border-zinc-100 flex items-center justify-between gap-3 bg-zinc-50/50">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-2xl bg-zinc-200 hover:bg-zinc-300 text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
          >
            닫기
          </button>

          <button
            type="button"
            onClick={handleCartClick}
            disabled={inCart || adding}
            className={`px-5 py-2.5 rounded-2xl text-xs font-semibold transition-all shadow-sm flex items-center gap-1.5 ${
              inCart
                ? 'bg-zinc-100 text-zinc-400 border border-zinc-200 cursor-not-allowed'
                : adding
                ? 'bg-zinc-700 text-white cursor-wait opacity-80'
                : 'bg-[#171717] hover:bg-black text-white cursor-pointer active:scale-[0.98]'
            }`}
          >
            {adding ? (
              <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
            ) : inCart ? (
              <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            )}
            <span>{inCart ? '담기 완료' : adding ? '담는 중...' : '장바구니 담기'}</span>
          </button>
        </div>
      </div>
    </div>
  )
}
