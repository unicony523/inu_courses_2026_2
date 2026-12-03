'use client'

import React, { useState, useMemo } from 'react'
import Image from 'next/image'
import Pagination from '@/components/Pagination'
import { useToast } from '@/context/ToastContext'

export interface AdminUserOrder {
  id: string
  order_no: string
  total_credits: number
  total_price: number
  item_count: number
  status: 'pending' | 'completed' | 'cancelled'
  created_at: string
  order_items?: Array<{
    id: string
    course_name: string
    professor: string
    credits: number
    price: number
  }>
}

export interface AdminUserRow {
  id: string
  email: string | null
  full_name: string | null
  avatar_url: string | null
  role: 'user' | 'admin'
  created_at: string
  order_count: number
  total_paid_amount: number
  orders: AdminUserOrder[]
}

interface AdminUsersClientProps {
  initialUsers: AdminUserRow[]
  currentAdminId: string
}

export default function AdminUsersClient({
  initialUsers,
  currentAdminId,
}: AdminUsersClientProps) {
  const { showToast } = useToast()
  const [users, setUsers] = useState<AdminUserRow[]>(initialUsers)

  // 검색 상태
  const [searchQuery, setSearchQuery] = useState('')

  // 페이지네이션 (페이지당 20명)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 20

  // 1. 주문 내역 모달 상태
  const [selectedUserOrders, setSelectedUserOrders] = useState<AdminUserRow | null>(null)

  // 2. 권한 변경 확인 모달 상태
  const [roleChangeTarget, setRoleChangeTarget] = useState<{
    user: AdminUserRow
    newRole: 'user' | 'admin'
  } | null>(null)
  const [isUpdatingRole, setIsUpdatingRole] = useState(false)

  // 한국 시간 포맷터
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

  const formatShortDateKST = (dateString?: string | null) => {
    if (!dateString) return '-'
    const d = new Date(dateString)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    return `${yyyy}.${mm}.${dd}`
  }

  // 필터링 적용 (이름, 이메일 검색)
  const filteredUsers = useMemo(() => {
    let result = [...users]
    const query = searchQuery.trim().toLowerCase()

    if (query) {
      result = result.filter((u) => {
        const name = (u.full_name || '').toLowerCase()
        const email = (u.email || '').toLowerCase()
        return name.includes(query) || email.includes(query)
      })
    }

    return result
  }, [users, searchQuery])

  // 페이지네이션 슬라이싱
  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE))
  const paginatedUsers = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE
    return filteredUsers.slice(startIndex, startIndex + PAGE_SIZE)
  }, [filteredUsers, currentPage, PAGE_SIZE])

  // 검색 시 첫 페이지로 리셋
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value)
    setCurrentPage(1)
  }

  // 권한 변경 확정 실행
  const handleConfirmRoleChange = async () => {
    if (!roleChangeTarget) return
    setIsUpdatingRole(true)

    try {
      const res = await fetch('/api/admin/users/role', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetUserId: roleChangeTarget.user.id,
          role: roleChangeTarget.newRole,
        }),
      })

      const data = await res.json()
      if (!res.ok || !data.success) {
        showToast(data.error || '권한 변경에 실패했습니다.', 'error')
        return
      }

      showToast(`'${roleChangeTarget.user.full_name || roleChangeTarget.user.email}' 회원의 권한이 변경되었습니다.`, 'success')

      // 목록 상태 갱신
      setUsers((prev) =>
        prev.map((u) =>
          u.id === roleChangeTarget.user.id
            ? { ...u, role: roleChangeTarget.newRole }
            : u
        )
      )

      // 선택 모달 상태도 열려있다면 갱신
      if (selectedUserOrders?.id === roleChangeTarget.user.id) {
        setSelectedUserOrders((prev) => (prev ? { ...prev, role: roleChangeTarget.newRole } : null))
      }

      setRoleChangeTarget(null)
    } catch (err: any) {
      showToast(err.message || '서버 통신 중 오류가 발생했습니다.', 'error')
    } finally {
      setIsUpdatingRole(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* 1. 상단 통계 카드 & 헤더 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-950 tracking-tight">회원 관리</h2>
          <p className="text-xs text-zinc-500 mt-1">
            전체 가입 회원 목록, 수강 결제 현황 및 권한을 관리합니다.
          </p>
        </div>

        {/* 상단 간이 통계 */}
        <div className="flex items-center gap-3">
          <div className="px-4 py-2.5 rounded-2xl bg-white border border-zinc-200/80 shadow-xs flex items-center gap-3">
            <span className="text-xs text-zinc-500 font-medium">전체 회원</span>
            <span className="text-sm font-extrabold text-zinc-950 font-mono">
              {users.length.toLocaleString()}명
            </span>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-purple-50/60 border border-purple-100/80 shadow-xs flex items-center gap-3">
            <span className="text-xs text-purple-700 font-medium">관리자</span>
            <span className="text-sm font-extrabold text-purple-700 font-mono">
              {users.filter((u) => u.role === 'admin').length}명
            </span>
          </div>
        </div>
      </div>

      {/* 2. 검색 바 */}
      <div className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="relative w-full md:w-96">
          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={searchQuery}
            onChange={handleSearchChange}
            placeholder="회원 이름 또는 이메일 검색..."
            className="w-full pl-10 pr-4 py-2 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors placeholder-zinc-400"
          />
        </div>

        <div className="text-xs text-zinc-500 font-medium">
          검색 결과 <span className="font-bold text-zinc-900">{filteredUsers.length}</span>명
        </div>
      </div>

      {/* 3. 회원 목록 테이블 */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50/70 border-b border-zinc-200/80 text-zinc-500 font-semibold select-none">
                <th className="py-3.5 px-4 pl-6 w-14 text-center">번호</th>
                <th className="py-3.5 px-4 min-w-[200px]">회원 정보</th>
                <th className="py-3.5 px-4 min-w-[140px]">가입일</th>
                <th className="py-3.5 px-4 text-center min-w-[100px]">주문 건수</th>
                <th className="py-3.5 px-4 text-right min-w-[130px]">총 결제금액</th>
                <th className="py-3.5 px-4 text-center min-w-[130px] pr-6">권한</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {paginatedUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-16 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <svg className="w-8 h-8 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                      <p>조건에 일치하는 회원이 없습니다.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedUsers.map((user, idx) => {
                  const isSelf = user.id === currentAdminId
                  const rowNumber = (currentPage - 1) * PAGE_SIZE + idx + 1

                  return (
                    <tr
                      key={user.id}
                      onClick={() => setSelectedUserOrders(user)}
                      className="hover:bg-zinc-50/70 cursor-pointer transition-colors group"
                    >
                      {/* 번호 */}
                      <td className="py-3.5 px-4 pl-6 text-center text-zinc-400 font-mono">
                        {rowNumber}
                      </td>

                      {/* 프로필 사진 + 이름 + 이메일 */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="relative w-9 h-9 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200/80 shrink-0">
                            {user.avatar_url ? (
                              <Image
                                src={user.avatar_url}
                                alt={user.full_name || '프로필'}
                                fill
                                sizes="36px"
                                className="object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-zinc-400 bg-zinc-100 font-bold text-xs">
                                {(user.full_name || user.email || 'U')[0].toUpperCase()}
                              </div>
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-zinc-900 truncate group-hover:text-purple-600 transition-colors">
                                {user.full_name || '이름 없음'}
                              </span>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded-md bg-purple-100 text-purple-700 text-[10px] font-bold">
                                  본인
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-zinc-400 truncate">
                              {user.email || '-'}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* 가입일 */}
                      <td className="py-3.5 px-4 text-zinc-600 font-medium">
                        {formatShortDateKST(user.created_at)}
                      </td>

                      {/* 주문 건수 */}
                      <td className="py-3.5 px-4 text-center">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full font-mono text-[11px] font-bold ${
                          user.order_count > 0
                            ? 'bg-blue-50 text-blue-600'
                            : 'bg-zinc-100 text-zinc-400'
                        }`}>
                          {user.order_count}건
                        </span>
                      </td>

                      {/* 총 결제금액 (completed 기준) */}
                      <td className="py-3.5 px-4 text-right font-mono font-bold">
                        <span className={user.total_paid_amount > 0 ? 'text-zinc-900' : 'text-zinc-400'}>
                          {user.total_paid_amount.toLocaleString()}원
                        </span>
                      </td>

                      {/* 권한 select (본인 계정은 비활성화) */}
                      <td
                        className="py-3.5 px-4 text-center pr-6"
                        onClick={(e) => e.stopPropagation()} // 행 클릭 모달 열림 방지
                      >
                        <div className="inline-flex items-center">
                          <select
                            value={user.role}
                            disabled={isSelf}
                            onChange={(e) => {
                              const newRole = e.target.value as 'user' | 'admin'
                              if (newRole !== user.role) {
                                setRoleChangeTarget({ user, newRole })
                              }
                            }}
                            className={`px-2.5 py-1 text-xs font-bold rounded-xl border transition-all cursor-pointer disabled:cursor-not-allowed ${
                              user.role === 'admin'
                                ? 'bg-purple-50 text-purple-700 border-purple-200 hover:bg-purple-100'
                                : 'bg-zinc-50 text-zinc-600 border-zinc-200 hover:bg-zinc-100'
                            } ${isSelf ? 'opacity-70 bg-zinc-100 text-zinc-400 border-zinc-200 cursor-not-allowed' : ''}`}
                            title={isSelf ? '본인 계정의 권한은 변경할 수 없습니다.' : '권한 변경'}
                          >
                            <option value="user">user</option>
                            <option value="admin">admin</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* 4. 하단 페이지네이션 */}
        {totalPages > 1 && (
          <div className="py-4 border-t border-zinc-100 bg-zinc-50/50 flex justify-center">
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        )}
      </div>

      {/* 5. 회원별 주문 목록 모달 */}
      {selectedUserOrders && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
            onClick={() => setSelectedUserOrders(null)}
          />

          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
            {/* 모달 헤더 */}
            <div className="p-5 px-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/50">
              <div className="flex items-center gap-3">
                <div className="relative w-10 h-10 rounded-full overflow-hidden bg-zinc-100 border border-zinc-200 shrink-0">
                  {selectedUserOrders.avatar_url ? (
                    <Image
                      src={selectedUserOrders.avatar_url}
                      alt={selectedUserOrders.full_name || '프로필'}
                      fill
                      sizes="40px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-400 bg-zinc-100 font-bold text-sm">
                      {(selectedUserOrders.full_name || selectedUserOrders.email || 'U')[0].toUpperCase()}
                    </div>
                  )}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-bold text-zinc-950">
                      {selectedUserOrders.full_name || '이름 없음'}
                    </h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      selectedUserOrders.role === 'admin'
                        ? 'bg-purple-100 text-purple-700'
                        : 'bg-zinc-100 text-zinc-600'
                    }`}>
                      {selectedUserOrders.role}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400">
                    {selectedUserOrders.email || '-'} · 가입일: {formatDateKST(selectedUserOrders.created_at)}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedUserOrders(null)}
                className="p-2 rounded-2xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* 모달 바디: 주문 목록 */}
            <div className="p-6 overflow-y-auto space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-zinc-900">
                  수강 결제/주문 이력 ({selectedUserOrders.orders.length}건)
                </h4>
                <div className="text-xs text-zinc-500">
                  총 결제액:{' '}
                  <span className="font-extrabold text-blue-600 font-mono">
                    {selectedUserOrders.total_paid_amount.toLocaleString()}원
                  </span>
                </div>
              </div>

              {selectedUserOrders.orders.length === 0 ? (
                <div className="p-12 text-center rounded-2xl bg-zinc-50 border border-zinc-100 text-zinc-400 text-xs">
                  주문 및 결제 이력이 없는 회원입니다.
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedUserOrders.orders.map((order) => {
                    return (
                      <div
                        key={order.id}
                        className="p-4 rounded-2xl bg-zinc-50/70 border border-zinc-200/80 space-y-3"
                      >
                        <div className="flex items-center justify-between text-xs border-b border-zinc-100 pb-2">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-zinc-900">
                              주문 #{order.order_no.slice(0, 8)}
                            </span>
                            <span className="text-zinc-400">·</span>
                            <span className="text-zinc-500">
                              {formatDateKST(order.created_at)}
                            </span>
                          </div>

                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            order.status === 'completed'
                              ? 'bg-blue-50 text-blue-600 border border-blue-200/60'
                              : order.status === 'cancelled'
                              ? 'bg-red-50 text-red-600 border border-red-200/60'
                              : 'bg-zinc-100 text-zinc-500 border border-zinc-200'
                          }`}>
                            {order.status === 'completed' ? '결제완료' : order.status === 'cancelled' ? '환불완료' : '결제대기'}
                          </span>
                        </div>

                        {/* 신청 교과목 목록 */}
                        <div className="space-y-1.5">
                          {order.order_items && order.order_items.length > 0 ? (
                            order.order_items.map((item) => (
                              <div
                                key={item.id}
                                className="flex items-center justify-between text-xs bg-white p-2.5 rounded-xl border border-zinc-100"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-zinc-900">
                                    {item.course_name}
                                  </span>
                                  <span className="text-[11px] text-zinc-400">
                                    ({item.professor} 교수 · {item.credits}학점)
                                  </span>
                                </div>
                                <span className="font-mono text-zinc-700">
                                  {Number(item.price).toLocaleString()}원
                                </span>
                              </div>
                            ))
                          ) : (
                            <p className="text-xs text-zinc-400 italic">교과목 정보 없음</p>
                          )}
                        </div>

                        {/* 주문 요약 */}
                        <div className="flex items-center justify-between pt-1 text-xs">
                          <span className="text-zinc-500">
                            총 {order.item_count}과목 · {order.total_credits}학점
                          </span>
                          <span className="font-extrabold text-zinc-900 font-mono text-sm">
                            {Number(order.total_price).toLocaleString()}원
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* 모달 푸터 */}
            <div className="p-4 px-6 border-t border-zinc-100 bg-zinc-50/50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedUserOrders(null)}
                className="px-5 py-2 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold border border-zinc-200 transition-all cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. 권한 변경 확인 모달 */}
      {roleChangeTarget && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => {
              if (!isUpdatingRole) setRoleChangeTarget(null)
            }}
          />

          <div className="relative w-full max-w-sm bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col p-6 animate-in fade-in zoom-in-95 duration-150">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center mb-4 ${
              roleChangeTarget.newRole === 'admin'
                ? 'bg-purple-100 text-purple-600'
                : 'bg-amber-100 text-amber-600'
            }`}>
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>

            <h3 className="text-base font-bold text-zinc-950 mb-1">
              회원 권한 변경 확인
            </h3>
            <p className="text-xs text-zinc-500 mb-5 leading-relaxed">
              <strong className="text-zinc-900 font-semibold">
                {roleChangeTarget.user.full_name || roleChangeTarget.user.email}
              </strong>
              님의 권한을{' '}
              <span className="font-mono font-bold text-zinc-900">
                {roleChangeTarget.user.role}
              </span>
              에서{' '}
              <span className={`font-mono font-bold ${
                roleChangeTarget.newRole === 'admin' ? 'text-purple-600' : 'text-zinc-700'
              }`}>
                {roleChangeTarget.newRole}
              </span>
              (으)로 변경하시겠습니까?
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={isUpdatingRole}
                onClick={() => setRoleChangeTarget(null)}
                className="flex-1 py-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-all cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                disabled={isUpdatingRole}
                onClick={handleConfirmRoleChange}
                className="flex-1 py-2.5 rounded-2xl bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold transition-all shadow-sm cursor-pointer disabled:opacity-50 flex items-center justify-center gap-1.5"
              >
                {isUpdatingRole ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>변경 중...</span>
                  </>
                ) : (
                  <span>변경 확정</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
