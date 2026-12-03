'use client'

import React, { useState, useMemo } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import UserProfilePopover from '@/components/UserProfilePopover'
import CartSheet from '@/components/CartSheet'
import Pagination from '@/components/Pagination'
import { useCart } from '@/context/CartContext'

export interface OrderItemData {
  id: string
  order_id: string
  course_id: number
  course_name: string
  professor: string | null
  이수구분: string | null
  이수영역: string | null
  시간표: string | null
  credits: number
  price: number
}

export interface OrderData {
  id: string
  order_no: string
  user_id: string
  total_credits: number
  total_price: number
  item_count: number
  status: 'pending' | 'completed' | 'cancelled'
  created_at: string
  cancelled_at: string | null
  order_name?: string | null
  payment_key?: string | null
  payment_method?: string | null
  approved_at?: string | null
  order_items?: OrderItemData[]
}

interface OrdersClientPageProps {
  orders: OrderData[]
}

export default function OrdersClientPage({ orders }: OrdersClientPageProps) {
  const { cartCount } = useCart()
  const [isCartSheetOpen, setIsCartSheetOpen] = useState(false)

  // 필터 탭: 'all' | 'completed' | 'cancelled'
  const [filterTab, setFilterTab] = useState<'all' | 'completed' | 'cancelled'>('all')
  // 페이지네이션 (페이지당 10건)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 10

  // 필터링 적용 (pending은 제외하고 completed / cancelled만 대상)
  const nonPendingOrders = useMemo(() => {
    return orders.filter((o) => o.status === 'completed' || o.status === 'cancelled')
  }, [orders])

  const filteredOrders = useMemo(() => {
    if (filterTab === 'all') return nonPendingOrders
    return nonPendingOrders.filter((o) => o.status === filterTab)
  }, [nonPendingOrders, filterTab])

  // 총 페이지 수 및 현재 페이지 주문 목록 계산
  const totalPages = Math.ceil(filteredOrders.length / PAGE_SIZE)
  const displayedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredOrders.slice(start, start + PAGE_SIZE)
  }, [filteredOrders, currentPage])

  // 날짜 포맷 (YYYY.MM.DD HH:mm)
  const formatDate = (isoString: string) => {
    const d = new Date(isoString)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] flex flex-col font-sans">
      {/* 상단 공통 네비게이션 헤더 */}
      <header className="w-full bg-white border-b border-zinc-200/80 px-6 py-4 flex items-center justify-between sticky top-0 z-40">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-xl bg-[#171717] text-white flex items-center justify-center font-bold text-xs">
            INU
          </div>
          <span className="font-bold text-sm tracking-tight text-zinc-950">
            인천대학교 수강신청
          </span>
        </Link>

        {/* 오른쪽 상단 액션: 장바구니 링크(뱃지 포함) + 로그인 프로필 팝오버 */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setIsCartSheetOpen(true)}
            className="text-xs font-semibold text-zinc-700 hover:text-black px-3.5 py-1.5 rounded-full border border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
          >
            <svg className="w-3.5 h-3.5 text-zinc-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
            </svg>
            <span>장바구니</span>
            {cartCount > 0 && (
              <span className="min-w-[18px] h-[18px] px-1 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                {cartCount > 99 ? '99+' : cartCount}
              </span>
            )}
          </button>

          <UserProfilePopover />
        </div>
      </header>

      {/* 메인 본문 컨테이너 */}
      <main className="flex-1 w-full max-w-4xl mx-auto p-4 md:p-8 flex flex-col gap-6">
        {/* 상단 타이틀 & 뒤로가기 */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="p-2.5 rounded-2xl bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-700 transition-colors shadow-2xs"
              title="메인으로 돌아가기"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold text-zinc-950 tracking-tight">주문내역</h1>
                <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-200/80 text-zinc-700 font-bold">
                  전체 {orders.length}건
                </span>
              </div>
              <p className="text-xs text-zinc-400 mt-0.5">
                신청 완료된 수강신청 주문 및 취소 내역을 확인합니다.
              </p>
            </div>
          </div>

          <Link
            href="/"
            className="px-4 py-2 rounded-2xl bg-white border border-zinc-200 hover:bg-zinc-50 text-zinc-700 text-xs font-semibold transition-all shadow-xs"
          >
            교과목 둘러보기
          </Link>
        </div>

        {/* 필터 탭 (전체 / 신청완료 / 취소) */}
        <div className="flex items-center gap-2 p-1.5 bg-zinc-200/60 rounded-2xl w-fit">
          <button
            type="button"
            onClick={() => {
              setFilterTab('all')
              setCurrentPage(1)
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterTab === 'all'
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            전체 ({nonPendingOrders.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterTab('completed')
              setCurrentPage(1)
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterTab === 'completed'
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            결제완료 ({nonPendingOrders.filter((o) => o.status === 'completed').length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterTab('cancelled')
              setCurrentPage(1)
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
              filterTab === 'cancelled'
                ? 'bg-white text-zinc-950 shadow-xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            환불완료 ({nonPendingOrders.filter((o) => o.status === 'cancelled').length})
          </button>
        </div>

        {/* 주문 목록 카드 (최신순) */}
        {filteredOrders.length === 0 ? (
          /* 주문이 없을 때 안내 */
          <div className="min-h-[380px] bg-white rounded-3xl border border-zinc-200 shadow-sm flex flex-col items-center justify-center p-8 text-center">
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
            <h2 className="text-lg font-bold text-zinc-900">
              아직 주문내역이 없습니다
            </h2>
            <p className="text-xs text-zinc-400 mt-1 max-w-[240px] leading-relaxed">
              원하는 교과목을 장바구니에 담고 수강 신청을 진행해 보세요.
            </p>
            <Link
              href="/"
              className="mt-5 px-6 py-2.5 rounded-2xl bg-[#171717] hover:bg-black text-white text-xs font-semibold transition-all shadow-sm active:scale-95"
            >
              교과목 둘러보기
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {displayedOrders.map((order) => {
              const items = order.order_items || []
              const firstItem = items[0]
              const otherCount = order.item_count - 1
              const courseTitle = firstItem
                ? otherCount > 0
                  ? `${firstItem.course_name} 외 ${otherCount}건`
                  : firstItem.course_name
                : '신청 교과목'

              const isCompleted = order.status === 'completed'

              return (
                <div
                  key={order.id}
                  className="bg-white rounded-3xl p-6 border border-zinc-200/90 shadow-sm hover:shadow-md transition-all flex flex-col gap-4"
                >
                  {/* 상단: 주문번호, 주문일시, 결제수단/결제일시, 상태 뱃지 */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-3 border-b border-zinc-100">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="font-mono text-xs font-bold text-zinc-800">
                        {order.order_no}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        주문: {formatDate(order.created_at)}
                      </span>
                      {order.payment_method && (
                        <span className="text-[10px] px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 font-medium">
                          {order.payment_method}
                        </span>
                      )}
                      {order.approved_at && (
                        <span className="text-[11px] text-emerald-600 font-medium">
                          결제: {formatDate(order.approved_at)}
                        </span>
                      )}
                    </div>

                    <div>
                      {isCompleted ? (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
                          결제완료
                        </span>
                      ) : (
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 font-semibold">
                          환불완료
                        </span>
                      )}
                    </div>
                  </div>

                  {/* 중간: 대표 교과목명 + 외 N건 & 총 학점/총 결제금액 */}
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                      <h3 className="text-base font-bold text-zinc-950">
                        {courseTitle}
                      </h3>
                      {firstItem?.professor && (
                        <p className="text-xs text-zinc-500 mt-0.5">
                          대표교수: {firstItem.professor}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-5 text-xs text-right">
                      <div>
                        <span className="text-zinc-400 block text-[10px]">총 학점</span>
                        <strong className="text-emerald-600 font-bold text-sm">
                          {order.total_credits}학점
                        </strong>
                      </div>
                      <div className="border-l border-zinc-200 pl-4">
                        <span className="text-zinc-400 block text-[10px]">총 결제금액</span>
                        <strong className="text-blue-600 font-bold text-base">
                          {Number(order.total_price).toLocaleString()}원
                        </strong>
                      </div>
                    </div>
                  </div>

                  {/* 하단: 상세보기 버튼 */}
                  <div className="pt-2 flex justify-end">
                    <Link
                      href={`/orders/${order.id}`}
                      className="px-4 py-2 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-800 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-2xs"
                    >
                      <span>상세보기</span>
                      <svg className="w-3.5 h-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                      </svg>
                    </Link>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* 10건 단위 페이지네이션 */}
        {totalPages > 1 && (
          <div className="pt-4">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(p) => {
                setCurrentPage(p)
                window.scrollTo({ top: 0, behavior: 'smooth' })
              }}
            />
          </div>
        )}
      </main>

      {/* 장바구니 드로어 패널 */}
      <CartSheet
        isOpen={isCartSheetOpen}
        onClose={() => setIsCartSheetOpen(false)}
      />
    </div>
  )
}
