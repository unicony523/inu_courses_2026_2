'use client'

import React, { useState, useMemo } from 'react'
import Pagination from '@/components/Pagination'
import { OrderItemData } from '@/components/OrdersClientPage'
import { useToast } from '@/context/ToastContext'

export interface AdminOrderRow {
  id: string
  order_no: string
  user_id: string
  total_credits: number
  total_price: number
  item_count: number
  status: 'pending' | 'completed' | 'cancelled'
  created_at: string
  cancelled_at: string | null
  cancel_reason?: string | null
  order_name?: string | null
  payment_key?: string | null
  payment_method?: string | null
  approved_at?: string | null
  users?: {
    id: string
    full_name: string | null
    email: string | null
  } | null
  order_items?: OrderItemData[]
}

interface AdminOrdersClientProps {
  initialOrders: AdminOrderRow[]
}

export default function AdminOrdersClient({ initialOrders }: AdminOrdersClientProps) {
  const { showToast } = useToast()
  const [orders, setOrders] = useState<AdminOrderRow[]>(initialOrders)

  // 상세 모달 상태
  const [selectedOrder, setSelectedOrder] = useState<AdminOrderRow | null>(null)

  // 환불 사유 입력 모달 상태
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false)
  const [cancelReasonText, setCancelReasonText] = useState('')
  const [cancelling, setCancelling] = useState(false)

  // 필터 상태
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed' | 'cancelled'>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // 페이지네이션 (페이지당 20개)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 20

  // 한국 시간 포맷터 (YYYY.MM.DD HH:mm)
  const formatDateKST = (dateString?: string | null) => {
    if (!dateString) return '-'
    const d = new Date(dateString)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const min = String(d.getMinutes()).padStart(2, '0')
    return `${yyyy}.${mm}.${dd} ${hh}:${min}`
  }

  // 필터링 적용
  const filteredOrders = useMemo(() => {
    let result = [...orders]

    // 1. 상태 필터
    if (statusFilter !== 'all') {
      result = result.filter((o) => o.status === statusFilter)
    }

    // 2. 검색어 필터 (결제자 이름, 이메일, 주문번호)
    const query = searchQuery.trim().toLowerCase()
    if (query) {
      result = result.filter((o) => {
        const name = (o.users?.full_name || '').toLowerCase()
        const email = (o.users?.email || '').toLowerCase()
        const orderNo = (o.order_no || '').toLowerCase()
        const orderId = (o.id || '').toLowerCase()
        return name.includes(query) || email.includes(query) || orderNo.includes(query) || orderId.includes(query)
      })
    }

    // 3. 기간 필터 (한국 시간 기준 일자 비교)
    if (startDate) {
      const start = new Date(`${startDate}T00:00:00+09:00`).getTime()
      result = result.filter((o) => new Date(o.created_at).getTime() >= start)
    }
    if (endDate) {
      const end = new Date(`${endDate}T23:59:59.999+09:00`).getTime()
      result = result.filter((o) => new Date(o.created_at).getTime() <= end)
    }

    return result
  }, [orders, statusFilter, searchQuery, startDate, endDate])

  // 페이지네이션 슬라이스
  const totalPages = Math.ceil(filteredOrders.length / PAGE_SIZE)
  const displayedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredOrders.slice(start, start + PAGE_SIZE)
  }, [filteredOrders, currentPage])

  // CSV 다운로드 (UTF-8 with BOM for Excel)
  const handleDownloadCSV = () => {
    if (filteredOrders.length === 0) {
      alert('다운로드할 주문 내역이 없습니다.')
      return
    }

    const headers = [
      '주문번호',
      '토스_주문ID(UUID)',
      '결제자_이름',
      '결제자_이메일',
      '주문명',
      '교과목수',
      '총학점',
      '결제금액',
      '상태',
      '결제수단',
      '토스_결제키(payment_key)',
      '신청일시(KST)',
      '결제승인일시(KST)',
    ]

    const statusMap = {
      pending: '결제대기',
      completed: '결제완료',
      cancelled: '환불완료',
    }

    const rows = filteredOrders.map((o) => [
      `"${o.order_no}"`,
      `"${o.id}"`,
      `"${o.users?.full_name || '사용자'}"`,
      `"${o.users?.email || ''}"`,
      `"${(o.order_name || '').replace(/"/g, '""')}"`,
      o.item_count,
      o.total_credits,
      o.total_price,
      `"${statusMap[o.status] || o.status}"`,
      `"${o.payment_method || '-'}"`,
      `"${o.payment_key || '-'}"`,
      `"${formatDateKST(o.created_at)}"`,
      `"${formatDateKST(o.approved_at)}"`,
    ])

    const csvContent = [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n')
    // UTF-8 BOM 추가 (\uFEFF) -> 엑셀에서 한글 깨짐 방지
    const blob = new Blob(['\uFEFF' + csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `주문관리내역_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // 상태 뱃지 렌더러
  const renderStatusBadge = (status: 'pending' | 'completed' | 'cancelled') => {
    switch (status) {
      case 'completed':
        return (
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 font-semibold">
            결제완료
          </span>
        )
      case 'cancelled':
        return (
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-200 font-semibold">
            환불완료
          </span>
        )
      case 'pending':
      default:
        return (
          <span className="text-xs px-2.5 py-0.5 rounded-full bg-zinc-100 text-zinc-500 border border-zinc-200 font-semibold">
            결제대기
          </span>
        )
    }
  }

  return (
    <div className="space-y-5 font-sans">
      {/* 1. 상단 타이틀 & CSV 다운로드 버튼 */}
      <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-zinc-950 tracking-tight">
              주문 관리
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
              전체 {orders.length}건
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            전체 사용자의 수강신청 주문 내역 및 토스 결제 승인 상태를 실시간으로 확인합니다.
          </p>
        </div>

        {/* CSV 다운로드 버튼 (UTF-8 BOM) */}
        <button
          type="button"
          onClick={handleDownloadCSV}
          className="px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-800 text-xs font-semibold border border-zinc-200 transition-all shadow-xs flex items-center gap-2 cursor-pointer active:scale-95 shrink-0"
        >
          <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          <span>CSV 다운로드 (Excel)</span>
        </button>
      </div>

      {/* 2. 필터 컨트롤 바 (상태, 기간, 결제자 검색) */}
      <div className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-xs flex flex-col gap-3">
        <div className="flex flex-col md:flex-row items-center gap-3">
          {/* 상태 필터 셀렉트 */}
          <div className="w-full md:w-36 relative shrink-0">
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as any)
                setCurrentPage(1)
              }}
              className="w-full h-11 pl-3.5 pr-8 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-semibold rounded-2xl border border-zinc-200 transition-colors appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
            >
              <option value="all">상태 (전체)</option>
              <option value="completed">결제완료</option>
              <option value="pending">결제대기</option>
              <option value="cancelled">환불완료</option>
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
              </svg>
            </div>
          </div>

          {/* 기간 필터 (시작일 ~ 종료일) */}
          <div className="w-full md:w-auto flex items-center gap-2 shrink-0 text-xs">
            <div className="relative">
              <input
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-11 px-3 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-medium rounded-2xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
              />
            </div>
            <span className="text-zinc-400">~</span>
            <div className="relative">
              <input
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value)
                  setCurrentPage(1)
                }}
                className="h-11 px-3 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-medium rounded-2xl border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
              />
            </div>
          </div>

          {/* 결제자 검색 텍스트 입력창 */}
          <div className="w-full flex-1 relative">
            <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-zinc-400">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder="결제자 이름, 이메일 또는 주문번호로 검색..."
              className="w-full h-11 pl-10 pr-4 bg-zinc-50 hover:bg-zinc-100 text-zinc-900 text-xs rounded-2xl border border-zinc-200 placeholder-zinc-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
            />
          </div>

          {/* 조건 초기화 */}
          {(statusFilter !== 'all' || searchQuery || startDate || endDate) && (
            <button
              type="button"
              onClick={() => {
                setStatusFilter('all')
                setSearchQuery('')
                setStartDate('')
                setEndDate('')
                setCurrentPage(1)
              }}
              className="h-11 px-4 text-xs font-semibold text-zinc-500 hover:text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-2xl transition-colors cursor-pointer shrink-0"
            >
              초기화
            </button>
          )}
        </div>
      </div>

      {/* 3. 주문 목록 테이블 카드 */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-zinc-500 font-semibold select-none">
                <th className="py-3.5 px-4 w-28">주문번호</th>
                <th className="py-3.5 px-4 w-44">결제자 (이름·이메일)</th>
                <th className="py-3.5 px-4">주문명 / 신청내역</th>
                <th className="py-3.5 px-4 text-center w-20">과목 수</th>
                <th className="py-3.5 px-4 text-center w-20">총 학점</th>
                <th className="py-3.5 px-4 text-right w-28">결제금액</th>
                <th className="py-3.5 px-4 w-28 font-mono">toss_order_id</th>
                <th className="py-3.5 px-4 text-center w-24">상태</th>
                <th className="py-3.5 px-4 text-right w-36">신청일시 (KST)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {displayedOrders.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-zinc-400">
                    검색 조건에 일치하는 주문 내역이 없습니다.
                  </td>
                </tr>
              ) : (
                displayedOrders.map((order) => {
                  const shortOrderNo = order.order_no ? order.order_no.substring(0, 8) : '-'
                  const shortUuid = order.id ? order.id.substring(0, 8) : '-'
                  const userName = order.users?.full_name || '사용자'
                  const userEmail = order.users?.email || '-'

                  return (
                    <tr
                      key={order.id}
                      onClick={() => setSelectedOrder(order)}
                      className="hover:bg-purple-50/40 transition-colors cursor-pointer group"
                    >
                      {/* 주문번호 앞 8자리 */}
                      <td className="py-3.5 px-4 font-mono font-bold text-zinc-900 group-hover:text-purple-600 transition-colors">
                        <span title={order.order_no}>{shortOrderNo}...</span>
                      </td>

                      {/* 결제자 이름 & 이메일 */}
                      <td className="py-3.5 px-4">
                        <p className="font-bold text-zinc-900 truncate max-w-[150px]">{userName}</p>
                        <p className="text-[11px] text-zinc-400 truncate max-w-[150px]" title={userEmail}>
                          {userEmail}
                        </p>
                      </td>

                      {/* 주문명 */}
                      <td className="py-3.5 px-4 text-zinc-800 font-medium">
                        <span className="truncate max-w-[200px] block" title={order.order_name || '수강신청'}>
                          {order.order_name || '수강신청'}
                        </span>
                      </td>

                      {/* 과목 수 */}
                      <td className="py-3.5 px-4 text-center text-zinc-600 font-medium">
                        {order.item_count}과목
                      </td>

                      {/* 총 학점 */}
                      <td className="py-3.5 px-4 text-center font-bold text-emerald-600">
                        {order.total_credits}학점
                      </td>

                      {/* 결제금액 */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-blue-600">
                        {Number(order.total_price).toLocaleString()}원
                      </td>

                      {/* toss_order_id (uuid 앞 8자리) */}
                      <td className="py-3.5 px-4 font-mono text-[11px] text-zinc-400">
                        <span title={order.id}>{shortUuid}...</span>
                      </td>

                      {/* 상태 뱃지 */}
                      <td className="py-3.5 px-4 text-center">
                        {renderStatusBadge(order.status)}
                      </td>

                      {/* 신청일시 (한국 시간) */}
                      <td className="py-3.5 px-4 text-right text-zinc-500 font-mono text-[11px]">
                        {formatDateKST(order.created_at)}
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. 하단 페이지네이션 및 현황 안내 */}
        <div className="p-4 px-6 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-zinc-50/40">
          <span className="text-xs text-zinc-400">
            총 <strong className="text-zinc-800 font-semibold">{filteredOrders.length}</strong>건의 주문 (페이지당 20개)
          </span>

          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={(page) => {
              setCurrentPage(page)
              window.scrollTo({ top: 0, behavior: 'smooth' })
            }}
          />
        </div>
      </div>

      {/* 5. 주문 상세 모달 (행 클릭 시) */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* 딤 배경 */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setSelectedOrder(null)}
          />

          {/* 모달 창 */}
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col max-h-[88vh] animate-in fade-in zoom-in-95 duration-150">
            {/* 상단 헤더 */}
            <div className="p-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-[#171717] text-white flex items-center justify-center shadow-xs">
                  <svg className="w-5 h-5 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-zinc-950 tracking-tight">
                      주문 상세 정보
                    </h2>
                    {renderStatusBadge(selectedOrder.status)}
                  </div>
                  <p className="text-xs text-zinc-400 mt-0.5 font-mono">
                    주문번호: {selectedOrder.order_no}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="p-2 text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 rounded-xl transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* 모달 본문 */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs">
              {/* 결제자 및 결제 메타 카드 */}
              <div className="bg-zinc-50 rounded-2xl p-4 border border-zinc-200/70 space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-zinc-400 block text-[11px]">결제자 성명</span>
                    <strong className="text-zinc-900 font-semibold">{selectedOrder.users?.full_name || '사용자'}</strong>
                  </div>
                  <div>
                    <span className="text-zinc-400 block text-[11px]">결제자 이메일</span>
                    <strong className="text-zinc-900 font-semibold">{selectedOrder.users?.email || '-'}</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-200/60">
                  <div>
                    <span className="text-zinc-400 block text-[11px]">toss_order_id (UUID)</span>
                    <span className="font-mono text-zinc-700 text-[11px] break-all">{selectedOrder.id}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 block text-[11px]">toss_payment_key</span>
                    <span className="font-mono text-zinc-700 text-[11px] break-all">
                      {selectedOrder.payment_key || '미발급(대기상태)'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-200/60">
                  <div>
                    <span className="text-zinc-400 block text-[11px]">신청일시 (KST)</span>
                    <span className="font-mono text-zinc-700">{formatDateKST(selectedOrder.created_at)}</span>
                  </div>
                  <div>
                    <span className="text-zinc-400 block text-[11px]">결제수단 / 승인일시</span>
                    <span className="font-mono text-zinc-700">
                      {selectedOrder.payment_method || '-'} / {formatDateKST(selectedOrder.approved_at)}
                    </span>
                  </div>
                </div>
              </div>

              {/* 신청 교과목 스냅샷 목록 (order_items) */}
              <div>
                <h3 className="font-bold text-zinc-900 mb-2.5 flex items-center justify-between">
                  <span>신청 교과목 스냅샷 ({selectedOrder.order_items?.length || 0}과목)</span>
                  <span className="text-emerald-600 font-semibold">총 {selectedOrder.total_credits}학점</span>
                </h3>

                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {(selectedOrder.order_items || []).map((item) => (
                    <div
                      key={item.id}
                      className="p-3.5 rounded-2xl bg-white border border-zinc-200/80 shadow-2xs flex items-center justify-between"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 mb-1">
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600">
                            {item.이수구분 || '교양'}
                          </span>
                          {item.이수영역 && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-purple-50 text-purple-700">
                              {item.이수영역}
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-zinc-900 truncate">{item.course_name}</p>
                        <p className="text-[11px] text-zinc-400 mt-0.5">
                          담당교수: <span className="text-zinc-600">{item.professor || '미정'}</span> | {item.credits}학점
                        </p>
                      </div>

                      <div className="text-right shrink-0 pl-3">
                        <span className="text-sm font-mono font-bold text-blue-600">
                          {Number(item.price).toLocaleString()}원
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 결제 금액 합계 배너 */}
              <div className="p-4 rounded-2xl bg-purple-50/50 border border-purple-100 flex items-center justify-between">
                <span className="font-bold text-purple-950">총 결제금액</span>
                <span className="text-lg font-extrabold text-blue-600 font-mono">
                  {Number(selectedOrder.total_price).toLocaleString()}원
                </span>
              </div>
            </div>

            {/* 모달 푸터 액션 */}
            <div className="p-5 px-6 border-t border-zinc-100 bg-zinc-50/50 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="px-5 py-2.5 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold border border-zinc-200 transition-all cursor-pointer"
              >
                닫기
              </button>

              {/* '환불하기' 버튼 (completed 상태일 때만 노출) */}
              {selectedOrder.status === 'completed' && (
                <button
                  type="button"
                  onClick={() => {
                    setCancelReasonText('')
                    setIsCancelModalOpen(true)
                  }}
                  className="px-5 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer active:scale-95 flex items-center gap-1.5"
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 15v-1a4 4 0 00-4-4H8m0 0l3 3m-3-3l3-3m9 14V5a2 2 0 00-2-2H6a2 2 0 00-2 2v16l4-2 4 2 4-2 4 2z" />
                  </svg>
                  <span>환불하기</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 6. 환불 사유 입력 확인 모달 (필수 입력) */}
      {isCancelModalOpen && selectedOrder && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs transition-opacity"
            onClick={() => {
              if (!cancelling) setIsCancelModalOpen(false)
            }}
          />

          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mb-4">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
            </div>

            <h3 className="text-base font-bold text-zinc-950 mb-1">
              수강신청 결제 환불 (결제 취소)
            </h3>
            <p className="text-xs text-zinc-500 mb-4 leading-relaxed">
              토스페이먼츠 결제 승인을 전액 취소하고 주문 상태를 '환불완료'로 변경합니다. 취소 사유를 반드시 입력해주세요.
            </p>

            <div className="space-y-1.5 mb-5">
              <label className="block text-xs font-semibold text-zinc-700">
                환불 사유 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={cancelReasonText}
                onChange={(e) => setCancelReasonText(e.target.value)}
                placeholder="예: 고객 단순 변심, 수강 정정 기간 취소, 과오납 환불 등"
                rows={3}
                className="w-full p-3 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-colors resize-none placeholder-zinc-400"
              />
            </div>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={cancelling}
                onClick={() => setIsCancelModalOpen(false)}
                className="flex-1 py-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-all cursor-pointer"
              >
                닫기
              </button>
              <button
                type="button"
                disabled={cancelling || !cancelReasonText.trim()}
                onClick={async () => {
                  if (!cancelReasonText.trim()) return
                  setCancelling(true)

                  try {
                    const res = await fetch('/api/admin/payment/cancel', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({
                        orderId: selectedOrder.id,
                        cancelReason: cancelReasonText.trim(),
                      }),
                    })

                    const data = await res.json()

                    if (!res.ok || !data.success) {
                      showToast(data.message || data.error || '환불 처리에 실패했습니다.', 'error')
                      return
                    }

                    showToast('환불이 완료되었습니다.', 'success')

                    // 목록 갱신
                    setOrders((prev) =>
                      prev.map((o) =>
                        o.id === selectedOrder.id
                          ? {
                              ...o,
                              status: 'cancelled',
                              cancelled_at: data.order?.cancelled_at || new Date().toISOString(),
                              cancel_reason: cancelReasonText.trim(),
                            }
                          : o
                      )
                    )

                    // 상세 모달 상태 갱신
                    setSelectedOrder((prev) =>
                      prev
                        ? {
                            ...prev,
                            status: 'cancelled',
                            cancelled_at: data.order?.cancelled_at || new Date().toISOString(),
                            cancel_reason: cancelReasonText.trim(),
                          }
                        : null
                    )

                    setIsCancelModalOpen(false)
                  } catch (err: any) {
                    showToast(err.message || '환불 요청 중 오류가 발생했습니다.', 'error')
                  } finally {
                    setCancelling(false)
                  }
                }}
                className="flex-1 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {cancelling ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>환불 진행 중...</span>
                  </>
                ) : (
                  <span>환불 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
