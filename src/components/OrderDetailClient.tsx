'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { OrderData, OrderItemData } from '@/components/OrdersClientPage'
import { Course } from '@/types/course'
import CourseDetailModal from '@/components/CourseDetailModal'
import { useToast } from '@/context/ToastContext'
import { cancelOrder } from '@/lib/orders'
import { createClient } from '@/lib/supabase/client'

interface OrderDetailClientProps {
  initialOrder: OrderData
}

export default function OrderDetailClient({ initialOrder }: OrderDetailClientProps) {
  const router = useRouter()
  const { showToast } = useToast()

  const [order, setOrder] = useState<OrderData>(initialOrder)
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [loadingCourseId, setLoadingCourseId] = useState<number | null>(null)

  const isCancelled = order.status === 'cancelled'
  const items = order.order_items || []

  // 날짜 포맷 (YYYY.MM.DD HH:mm)
  const formatDate = (isoString?: string | null) => {
    if (!isoString) return '-'
    const d = new Date(isoString)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  }

  // 교과목명 클릭 시 courses 테이블에서 상세 정보 조회 후 기존 모달 띄우기
  const handleCourseClick = async (item: OrderItemData) => {
    if (loadingCourseId !== null) return
    setLoadingCourseId(item.course_id)

    try {
      const supabase = createClient()
      const { data, error } = await supabase
        .from('courses')
        .select('*')
        .eq('순번', item.course_id)
        .single()

      if (error || !data) {
        // courses 테이블에서 삭제되었거나 오류 발생 시 order_item 스냅샷 정보 기반으로 대체 객체 구성
        const fallbackCourse: Course = {
          순번: item.course_id,
          이수구분: item.이수구분 || '',
          이수영역: item.이수영역 || '',
          학수번호: '',
          교과목명: item.course_name,
          '교과목명(영문)': '',
          담당교수: item.professor || '',
          강의실: '',
          '시간표(교시)': item.시간표 || '',
          '시간표(시간)': item.시간표 || '',
          교시유형: '',
          수강가격: item.price,
          단가: 0,
          학점: item.credits,
          시수: item.credits,
          이론: item.credits,
          실습: 0,
          정원: 0,
          수업구분: '',
          수업유형: '',
          성적평가: '',
          원어강의: '',
        }
        setSelectedCourse(fallbackCourse)
      } else {
        setSelectedCourse(data as Course)
      }
      setIsModalOpen(true)
    } catch (err) {
      console.error('Error fetching course detail:', err)
      showToast('교과목 정보를 불러오는 중 오류가 발생했습니다.', 'error')
    } finally {
      setLoadingCourseId(null)
    }
  }

  // 신청 취소 실행
  const handleConfirmCancel = async () => {
    if (isCancelling) return
    setIsCancelling(true)

    try {
      const result = await cancelOrder(order.id)
      if (result.success) {
        setOrder((prev) => ({
          ...prev,
          status: 'cancelled',
          cancelled_at: result.cancelledAt || new Date().toISOString(),
        }))
        showToast('신청이 취소되었습니다', 'success')
        setIsCancelConfirmOpen(false)
        router.refresh()
      } else {
        showToast(result.error || '주문 취소에 실패했습니다.', 'error')
      }
    } catch (err: any) {
      showToast(err.message || '주문 취소 중 오류가 발생했습니다.', 'error')
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] p-4 md:p-8 flex items-center justify-center font-sans">
      <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-zinc-200/90 overflow-hidden flex flex-col animate-in fade-in zoom-in-95 duration-200">
        {/* 상단 헤더 영역 */}
        <div className="p-7 border-b border-zinc-100 bg-zinc-50/60 flex flex-col items-center text-center">
          <div
            className={`w-14 h-14 rounded-full flex items-center justify-center mb-3 shadow-xs ${
              isCancelled
                ? 'bg-zinc-200/80 text-zinc-600'
                : 'bg-emerald-100 text-emerald-600'
            }`}
          >
            {isCancelled ? (
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M6 18L18 6M6 6l12 12" />
              </svg>
            ) : (
              <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
              </svg>
            )}
          </div>

          <span
            className={`text-xs font-semibold px-3 py-1 rounded-full border mb-2 ${
              isCancelled
                ? 'bg-zinc-100 text-zinc-600 border-zinc-300'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {isCancelled ? '신청 취소' : '신청 완료'}
          </span>

          <h1 className="text-2xl font-bold text-zinc-950 tracking-tight">
            {isCancelled ? '취소된 수강신청 내역입니다' : '수강신청 상세 내역'}
          </h1>
          <p className="text-xs text-zinc-500 mt-1">
            주문번호: <strong className="font-mono text-zinc-800">{order.order_no}</strong>
          </p>
        </div>

        {/* 본문: 주문 일시, 취소 일시 & 결제 요약 */}
        <div className="p-7 space-y-6">
          {/* 일시 및 상태 안내 배너 */}
          <div className="bg-zinc-50/90 rounded-2xl p-4 border border-zinc-200/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 font-medium">주문번호</span>
              <span className="font-mono font-bold text-zinc-800">{order.order_no}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 font-medium">주문일시</span>
              <span className="text-zinc-800 font-medium">{formatDate(order.created_at)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-zinc-500 font-medium">현재상태</span>
              <span
                className={`font-semibold px-2 py-0.5 rounded text-[11px] ${
                  isCancelled
                    ? 'bg-zinc-200 text-zinc-700'
                    : 'bg-blue-100 text-blue-700'
                }`}
              >
                {isCancelled ? '취소됨' : '신청완료'}
              </span>
            </div>
            {isCancelled && (
              <div className="flex items-center justify-between text-rose-600 font-medium pt-1 border-t border-zinc-200/60">
                <span>취소일시</span>
                <span>{formatDate(order.cancelled_at)}</span>
              </div>
            )}
          </div>

          {/* 결제 요약 카드 */}
          <div>
            <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-2">
              결제 요약
            </h3>
            <div className="grid grid-cols-3 gap-3 bg-zinc-50/80 rounded-2xl p-4 border border-zinc-100 text-center">
              <div>
                <span className="text-[11px] text-zinc-400 font-medium">과목 수</span>
                <p className="text-base font-bold text-zinc-900 mt-0.5">{order.item_count}과목</p>
              </div>
              <div className="border-x border-zinc-200/70">
                <span className="text-[11px] text-zinc-400 font-medium">총 학점</span>
                <p className="text-base font-bold text-emerald-600 mt-0.5">{order.total_credits}학점</p>
              </div>
              <div>
                <span className="text-[11px] text-zinc-400 font-medium">총 결제금액</span>
                <p className="text-base font-bold text-blue-600 mt-0.5">
                  {Number(order.total_price).toLocaleString()}원
                </p>
              </div>
            </div>
          </div>

          {/* 신청된 교과목 목록 */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-xs font-bold text-zinc-500 uppercase tracking-wider">
                신청 교과목 목록 ({items.length})
              </h3>
              <span className="text-[11px] text-zinc-400">
                과목명을 누르면 상세정보를 볼 수 있습니다
              </span>
            </div>

            <div className="space-y-2.5">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-4 border border-zinc-200/90 shadow-2xs hover:border-zinc-300 transition-all flex items-center justify-between gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 mb-1.5 flex-wrap">
                      {item.이수구분 && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-700">
                          {item.이수구분}
                        </span>
                      )}
                      {item.이수영역 && (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700">
                          {item.이수영역}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCourseClick(item)}
                      disabled={loadingCourseId === item.course_id}
                      className="text-left font-bold text-sm text-zinc-900 hover:text-blue-600 transition-colors cursor-pointer group flex items-center gap-1.5 truncate max-w-full"
                    >
                      <span className="truncate group-hover:underline">{item.course_name}</span>
                      {loadingCourseId === item.course_id ? (
                        <svg className="w-3.5 h-3.5 animate-spin text-zinc-400 shrink-0" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                        </svg>
                      ) : (
                        <svg className="w-3.5 h-3.5 text-zinc-400 group-hover:text-blue-600 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                        </svg>
                      )}
                    </button>

                    <div className="text-xs text-zinc-500 mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span>담당교수: <strong className="text-zinc-700 font-medium">{item.professor || '미정'}</strong></span>
                      <span className="text-zinc-300">•</span>
                      <span>{item.credits}학점</span>
                    </div>

                    {item.시간표 && (
                      <p className="text-[11px] text-zinc-400 truncate mt-1 flex items-center gap-1">
                        <svg className="w-3 h-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{item.시간표}</span>
                      </p>
                    )}
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm font-bold text-blue-600">
                      {item.price ? `${Number(item.price).toLocaleString()}원` : '0원'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 하단 푸터 액션 영역 */}
        <div className="p-5 px-7 border-t border-zinc-100 bg-zinc-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <Link
            href="/orders"
            className="w-full sm:w-auto px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold border border-zinc-200 transition-all text-center flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
          >
            <svg className="w-4 h-4 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            <span>주문내역으로 돌아가기</span>
          </Link>

          {!isCancelled && (
            <button
              type="button"
              onClick={() => setIsCancelConfirmOpen(true)}
              className="w-full sm:w-auto px-6 py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-600 hover:text-rose-700 text-xs font-bold border border-rose-200 transition-all cursor-pointer shadow-2xs text-center"
            >
              신청 취소
            </button>
          )}
        </div>
      </div>

      {/* 기존 교과목 상세 모달 재사용 */}
      <CourseDetailModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedCourse(null)
        }}
      />

      {/* 신청 취소 확인 모달 */}
      {isCancelConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100 text-center animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-rose-100 text-rose-600 mx-auto mb-3 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>

            <h3 className="text-base font-bold text-zinc-900 mb-1">
              수강신청을 취소하시겠습니까?
            </h3>
            <p className="text-xs text-zinc-500 mb-5 leading-relaxed">
              취소하시면 신청된 모든 교과목의 수강신청이 취소 상태로 변경됩니다. 계속 진행하시겠습니까?
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setIsCancelConfirmOpen(false)}
                disabled={isCancelling}
                className="flex-1 py-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-all cursor-pointer"
              >
                닫기
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={isCancelling}
                className="flex-1 py-2.5 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold transition-all cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
              >
                {isCancelling ? (
                  <>
                    <svg className="w-3.5 h-3.5 animate-spin text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <span>취소 중...</span>
                  </>
                ) : (
                  <span>취소 확인</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
