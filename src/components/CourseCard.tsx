'use client'

import React, { useState } from 'react'
import { Course } from '@/types/course'
import { useCart } from '@/context/CartContext'
import { useToast } from '@/context/ToastContext'

interface CourseCardProps {
  course: Course
  onDetail?: (course: Course) => void
}

export default function CourseCard({ course, onDetail }: CourseCardProps) {
  const { addToCart, isInCart } = useCart()
  const { showToast } = useToast()
  const inCart = isInCart(course.순번)
  const [adding, setAdding] = useState(false)

  // 시간표 문자열 정리
  const scheduleText = course['시간표(시간)'] || course['시간표(교시)'] || '시간 미지정'

  // 수강가격 포맷팅
  const formattedPrice =
    course.수강가격 != null
      ? `${Number(course.수강가격).toLocaleString()}원`
      : '가격 미정'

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

  return (
    <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-sm hover:shadow-md transition-all flex flex-col justify-between group">
      <div>
        {/* 상단 라벨 및 자세히 버튼 */}
        <div className="flex items-start justify-between gap-2 mb-2">
          <span className="text-[11px] font-medium text-zinc-500 truncate max-w-[160px]">
            {course.이수영역 || course.이수구분}
          </span>
          <button
            type="button"
            onClick={() => onDetail?.(course)}
            className="text-[11px] font-medium text-zinc-600 hover:text-black px-2.5 py-1 rounded-full border border-zinc-200 hover:border-zinc-400 bg-white transition-colors cursor-pointer shrink-0 active:scale-95"
          >
            자세히
          </button>
        </div>

        {/* 메인 교과목명 */}
        <h3
          className="text-xl font-bold text-zinc-950 tracking-tight line-clamp-1 mb-2"
          title={course.교과목명}
        >
          {course.교과목명}
        </h3>

        {/* 교수명 및 학수번호 뱃지 */}
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-zinc-200 bg-zinc-50 mb-3.5">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
          <span className="text-[11px] font-medium text-zinc-700">
            {course.담당교수 || '교수 미정'}
          </span>
          <span className="text-[10px] text-zinc-400 font-mono">
            {course.학수번호}
          </span>
        </div>

        {/* 교과목 상세 스펙 박스 (수강가격 포함) */}
        <div className="bg-zinc-50/80 rounded-2xl p-3 border border-zinc-100 flex flex-col gap-2 mb-3.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500">수강가격</span>
            <span className="font-bold text-blue-600 text-[13px]">
              {formattedPrice}
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500">학점 / 시수</span>
            <span className="font-semibold text-zinc-800">
              {course.학점}학점 ({course.시수}시간)
            </span>
          </div>
          <div className="flex items-center justify-between text-xs">
            <span className="text-zinc-500">정원</span>
            <span className="font-semibold text-zinc-800">
              {course.정원 ? `${course.정원}명` : '-'}
            </span>
          </div>
          <div className="pt-1.5 border-t border-zinc-200/60 flex items-center justify-between text-xs">
            <span className="text-zinc-500">성적평가</span>
            <span className="font-semibold text-zinc-900">
              {course.성적평가 || '상대평가'}
            </span>
          </div>
        </div>

        {/* 시간표 및 강의실 안내 */}
        <div className="text-[11px] text-zinc-500 leading-relaxed mb-4 px-0.5 line-clamp-2">
          {scheduleText}
          {course.강의실 && (
            <span className="block text-zinc-400 truncate mt-0.5">
              {course.강의실}
            </span>
          )}
        </div>
      </div>

      {/* 카드 하단 장바구니 담기 버튼 */}
      <button
        type="button"
        onClick={handleCartClick}
        disabled={inCart || adding}
        className={`w-full py-2.5 px-4 text-xs font-semibold rounded-2xl transition-all shadow-sm flex items-center justify-center gap-1.5 ${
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
  )
}
