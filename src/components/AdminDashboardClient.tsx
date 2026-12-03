'use client'

import React from 'react'
import Link from 'next/link'
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Cell,
} from 'recharts'

export interface DashboardStatsData {
  kpi: {
    total_revenue: number
    total_orders_count: number
    total_users_count: number
    today_orders_count: number
    today_revenue: number
  }
  daily_sales: Array<{
    date: string
    full_date: string
    amount: number
    count: number
  }>
  division_credits: Array<{
    division: string
    credits: number
    count: number
  }>
  top_courses: Array<{
    course_name: string
    professor: string
    enroll_count: number
    total_price: number
  }>
  recent_orders: Array<{
    id: string
    order_no: string
    short_order_no: string
    customer_name: string
    customer_email: string
    total_price: number
    status: 'completed' | 'cancelled'
    order_time: string
  }>
}

interface AdminDashboardClientProps {
  stats: DashboardStatsData
}

// 이수구분 막대 그래프 색상 팔레트
const BAR_COLORS = ['#8b5cf6', '#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#6366f1']

export default function AdminDashboardClient({ stats }: AdminDashboardClientProps) {
  const { kpi, daily_sales, division_credits, top_courses, recent_orders } = stats

  // 커스텀 라인 차트 툴팁
  const CustomLineTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-[#171717] text-white p-3 rounded-2xl shadow-xl border border-zinc-700 text-xs">
          <p className="font-semibold text-zinc-300 mb-1">{data.full_date || label}</p>
          <p className="font-bold text-purple-400">
            매출: {Number(data.amount).toLocaleString()}원
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            결제 건수: {data.count}건
          </p>
        </div>
      )
    }
    return null
  }

  // 커스텀 바 차트 툴팁
  const CustomBarTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload
      return (
        <div className="bg-[#171717] text-white p-3 rounded-2xl shadow-xl border border-zinc-700 text-xs">
          <p className="font-semibold text-zinc-200 mb-1">{data.division}</p>
          <p className="font-bold text-emerald-400">
            신청 학점: {data.credits}학점
          </p>
          <p className="text-[11px] text-zinc-400 mt-0.5">
            신청 과목 수: {data.count}건
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="space-y-6">
      {/* 1. 상단 KPI 카드 4개 (completed 기준) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: 총 매출액 */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-zinc-400">총 누적 매출액</span>
            <div className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-zinc-950 tracking-tight">
              {Number(kpi.total_revenue || 0).toLocaleString()}
              <span className="text-sm font-semibold text-zinc-500 ml-1">원</span>
            </p>
            <p className="text-[11px] text-emerald-600 mt-1 font-medium">
              결제 완료 주문 기준
            </p>
          </div>
        </div>

        {/* KPI 2: 총 주문 건수 */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-zinc-400">총 주문 건수</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-zinc-950 tracking-tight">
              {Number(kpi.total_orders_count || 0).toLocaleString()}
              <span className="text-sm font-semibold text-zinc-500 ml-1">건</span>
            </p>
            <p className="text-[11px] text-blue-600 mt-1 font-medium">
              정상 결제 건 합계
            </p>
          </div>
        </div>

        {/* KPI 3: 총 회원 수 */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-zinc-400">총 등록 회원</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-zinc-950 tracking-tight">
              {Number(kpi.total_users_count || 0).toLocaleString()}
              <span className="text-sm font-semibold text-zinc-500 ml-1">명</span>
            </p>
            <p className="text-[11px] text-zinc-400 mt-1">
              Google 연동 가입 회원
            </p>
          </div>
        </div>

        {/* KPI 4: 오늘 결제 건수 / 오늘 매출액 */}
        <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col justify-between bg-gradient-to-br from-white to-purple-50/30">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-purple-900">오늘 결제 실적</span>
            <div className="w-8 h-8 rounded-xl bg-purple-600 text-white flex items-center justify-center shadow-xs">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            </div>
          </div>
          <div>
            <p className="text-2xl font-extrabold text-purple-700 tracking-tight">
              {Number(kpi.today_revenue || 0).toLocaleString()}
              <span className="text-sm font-semibold text-purple-500 ml-1">원</span>
            </p>
            <p className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1.5 font-medium">
              <span>오늘 건수:</span>
              <strong className="text-zinc-800">{kpi.today_orders_count || 0}건</strong>
              <span className="text-zinc-300">•</span>
              <span className="text-zinc-400">KST 기준</span>
            </p>
          </div>
        </div>
      </div>

      {/* 2. 차트 영역: 최근 14일 일별 매출 추이 & 이수구분별 신청 학점 비율 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 라인 차트: 최근 14일 일별 매출 추이 */}
        <div className="bg-white rounded-3xl p-6 md:p-7 border border-zinc-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-bold text-zinc-900">최근 14일 일별 매출 추이</h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                한국 시간(KST) 기준 결제완료 일자별 매출 합계
              </p>
            </div>
            <span className="text-xs font-semibold text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full">
              일별 매출
            </span>
          </div>

          <div className="w-full h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={daily_sales} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#94a3b8' }}
                  tickFormatter={(val) => `${(val / 10000).toLocaleString()}만`}
                  width={45}
                />
                <Tooltip content={<CustomLineTooltip />} />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="#8b5cf6"
                  strokeWidth={3}
                  dot={{ r: 3, fill: '#8b5cf6', strokeWidth: 2, stroke: '#ffffff' }}
                  activeDot={{ r: 6, fill: '#7c3aed' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 막대 차트: 이수구분별 신청 학점 비율 */}
        <div className="bg-white rounded-3xl p-6 md:p-7 border border-zinc-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-sm font-bold text-zinc-900">이수구분별 신청 학점 비율</h2>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                결제 완료된 교과목의 이수구분별 총 신청 학점
              </p>
            </div>
            <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full">
              학점 분포
            </span>
          </div>

          <div className="w-full h-64">
            {division_credits.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                아직 결제 완료된 수강 데이터가 없습니다.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={division_credits} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="division"
                    tickLine={false}
                    axisLine={{ stroke: '#e2e8f0' }}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                  />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    tickFormatter={(val) => `${val}학점`}
                    width={45}
                  />
                  <Tooltip content={<CustomBarTooltip />} />
                  <Bar dataKey="credits" radius={[8, 8, 0, 0]}>
                    {division_credits.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={BAR_COLORS[index % BAR_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* 3. 목록 영역: 인기 교과목 TOP 5 & 최근 주문 5건 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 인기 교과목 TOP 5 */}
        <div className="bg-white rounded-3xl p-6 md:p-7 border border-zinc-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <h2 className="text-sm font-bold text-zinc-900">인기 교과목 TOP 5</h2>
              </div>
              <span className="text-[11px] text-zinc-400">신청 건수 순</span>
            </div>

            {top_courses.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-400">
                집계된 교과목 데이터가 없습니다.
              </div>
            ) : (
              <div className="space-y-3">
                {top_courses.map((course, idx) => (
                  <div
                    key={`${course.course_name}-${idx}`}
                    className="p-3.5 rounded-2xl bg-zinc-50/80 hover:bg-zinc-100/70 border border-zinc-100 flex items-center justify-between transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-6 h-6 rounded-xl flex items-center justify-center text-xs font-bold shrink-0 ${
                          idx === 0
                            ? 'bg-amber-100 text-amber-700'
                            : idx === 1
                            ? 'bg-zinc-200 text-zinc-700'
                            : idx === 2
                            ? 'bg-amber-50 text-amber-600'
                            : 'bg-zinc-100 text-zinc-500'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-zinc-900 truncate">
                          {course.course_name}
                        </p>
                        <p className="text-[11px] text-zinc-400 truncate mt-0.5">
                          담당교수: <span className="text-zinc-600">{course.professor}</span>
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 pl-3">
                      <span className="text-xs font-bold text-purple-600 block">
                        {course.enroll_count}건 신청
                      </span>
                      <span className="text-[10px] text-zinc-400">
                        {Number(course.total_price).toLocaleString()}원
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* 최근 주문 5건 */}
        <div className="bg-white rounded-3xl p-6 md:p-7 border border-zinc-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-100 mb-4">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-600" />
                <h2 className="text-sm font-bold text-zinc-900">최근 주문 5건</h2>
              </div>
              <Link
                href="/admin/orders"
                className="text-xs font-semibold text-zinc-500 hover:text-black flex items-center gap-1 transition-colors"
              >
                <span>전체보기</span>
                <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            {recent_orders.length === 0 ? (
              <div className="py-12 text-center text-xs text-zinc-400">
                최근 접수된 주문이 없습니다.
              </div>
            ) : (
              <div className="space-y-3">
                {recent_orders.map((order) => {
                  const isCompleted = order.status === 'completed'
                  return (
                    <Link
                      key={order.id}
                      href="/admin/orders"
                      className="p-3.5 rounded-2xl bg-zinc-50/80 hover:bg-zinc-100/70 border border-zinc-100 flex items-center justify-between transition-colors block group cursor-pointer"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-zinc-800">
                            {order.short_order_no}...
                          </span>
                          <span
                            className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                              isCompleted
                                ? 'bg-blue-50 text-blue-700'
                                : 'bg-zinc-200 text-zinc-600'
                            }`}
                          >
                            {isCompleted ? '결제완료' : '결제취소'}
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-500 truncate">
                          {order.customer_name} ({order.customer_email || '이메일 없음'})
                        </p>
                      </div>

                      <div className="text-right shrink-0 pl-3">
                        <span className="text-xs font-bold text-zinc-900 block group-hover:text-blue-600 transition-colors">
                          {Number(order.total_price).toLocaleString()}원
                        </span>
                        <span className="text-[10px] text-zinc-400">
                          {order.order_time}
                        </span>
                      </div>
                    </Link>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
