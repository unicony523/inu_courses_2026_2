'use client'

import React, { useState, useMemo } from 'react'
import { COURSE_MENU_DATA } from '@/constants/courseMenu'
import Pagination from '@/components/Pagination'

export interface EnrollmentStudent {
  name: string
  email: string
  enrolled_at: string
}

export interface CourseEnrollmentRow {
  id: number
  course_id: number
  division: string
  area: string
  course_name: string
  professor: string
  credits: number
  capacity: number
  enrolled_count: number
  enrollment_rate: number
  students: EnrollmentStudent[]
}

interface AdminEnrollmentsClientProps {
  initialEnrollments: CourseEnrollmentRow[]
}

type SortOrder = 'desc' | 'asc' | null

export default function AdminEnrollmentsClient({
  initialEnrollments,
}: AdminEnrollmentsClientProps) {
  const [enrollments] = useState<CourseEnrollmentRow[]>(initialEnrollments)

  // 필터 상태
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDivision, setSelectedDivision] = useState('')
  const [selectedArea, setSelectedArea] = useState('')

  // 충원율 정렬 상태 ('desc' | 'asc' | null)
  const [rateSortOrder, setRateSortOrder] = useState<SortOrder>('desc')

  // 페이지네이션 (페이지당 20개)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 20

  // 신청자 명단 모달 상태
  const [selectedCourseModal, setSelectedCourseModal] = useState<CourseEnrollmentRow | null>(null)

  // 선택된 이수구분에 따른 하위 이수영역 옵션 목록
  const currentCategoryData = COURSE_MENU_DATA.find(
    (item) => item.category === selectedDivision
  )
  const areaOptions = currentCategoryData?.subCategories || []

  // 이수구분 변경 시 이수영역 초기화 및 첫 페이지로 이동
  const handleDivisionChange = (division: string) => {
    setSelectedDivision(division)
    setSelectedArea('')
    setCurrentPage(1)
  }

  // 충원율 정렬 토글
  const handleRateSortToggle = () => {
    if (rateSortOrder === 'desc') {
      setRateSortOrder('asc')
    } else if (rateSortOrder === 'asc') {
      setRateSortOrder(null)
    } else {
      setRateSortOrder('desc')
    }
    setCurrentPage(1)
  }

  // 필터링 및 정렬 적용
  const filteredAndSortedEnrollments = useMemo(() => {
    let result = [...enrollments]

    // 1. 이수구분 필터
    if (selectedDivision) {
      result = result.filter((item) => item.division === selectedDivision)
    }

    // 2. 이수영역 필터
    if (selectedArea) {
      result = result.filter((item) => item.area === selectedArea)
    }

    // 3. 교과목명 또는 교수명 검색
    const query = searchQuery.trim().toLowerCase()
    if (query) {
      result = result.filter(
        (item) =>
          item.course_name.toLowerCase().includes(query) ||
          (item.professor && item.professor.toLowerCase().includes(query))
      )
    }

    // 4. 충원율 정렬
    if (rateSortOrder) {
      result.sort((a, b) => {
        if (rateSortOrder === 'desc') {
          return b.enrollment_rate - a.enrollment_rate || b.enrolled_count - a.enrolled_count
        } else {
          return a.enrollment_rate - b.enrollment_rate || a.enrolled_count - b.enrolled_count
        }
      })
    }

    return result
  }, [enrollments, selectedDivision, selectedArea, searchQuery, rateSortOrder])

  // 페이지네이션 슬라이스
  const totalPages = Math.max(1, Math.ceil(filteredAndSortedEnrollments.length / PAGE_SIZE))
  const paginatedList = useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE
    return filteredAndSortedEnrollments.slice(startIndex, startIndex + PAGE_SIZE)
  }, [filteredAndSortedEnrollments, currentPage, PAGE_SIZE])

  // 전체 요약 통계 계산
  const totalCourses = enrollments.length
  const totalEnrolled = enrollments.reduce((sum, item) => sum + item.enrolled_count, 0)
  const fullCoursesCount = enrollments.filter((item) => item.enrollment_rate >= 100).length
  const nearFullCoursesCount = enrollments.filter((item) => item.enrollment_rate >= 80 && item.enrollment_rate < 100).length

  // CSV 다운로드 함수 (UTF-8 BOM 인코딩)
  const handleDownloadCsv = (course: CourseEnrollmentRow) => {
    if (!course.students || course.students.length === 0) return

    const headers = ['순번', '교과목명', '담당교수', '학점', '학생이름', '이메일', '신청일시(KST)']
    const rows = course.students.map((student, idx) => [
      String(idx + 1),
      `"${course.course_name.replace(/"/g, '""')}"`,
      `"${(course.professor || '').replace(/"/g, '""')}"`,
      String(course.credits),
      `"${student.name.replace(/"/g, '""')}"`,
      `"${student.email.replace(/"/g, '""')}"`,
      `"${student.enrolled_at}"`,
    ])

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute(
      'download',
      `수강신청자명단_${course.course_name.replace(/\s+/g, '_')}_${new Date().toISOString().slice(0, 10)}.csv`
    )
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* 1. 상단 타이틀 및 요약 통계 카드 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-zinc-950 tracking-tight">교과목별 수강 현황</h2>
          <p className="text-xs text-zinc-500 mt-1">
            결제 완료(completed) 기준 실시간 수강신청 인원 및 정원 충원율을 확인합니다.
          </p>
        </div>

        {/* 요약 뱃지 모음 */}
        <div className="flex items-center flex-wrap gap-2.5">
          <div className="px-3.5 py-2 rounded-2xl bg-white border border-zinc-200/80 shadow-xs flex items-center gap-2">
            <span className="text-xs text-zinc-400 font-medium">총 개설</span>
            <span className="text-xs font-extrabold text-zinc-900 font-mono">{totalCourses}과목</span>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-blue-50/70 border border-blue-100 shadow-xs flex items-center gap-2">
            <span className="text-xs text-blue-600 font-medium">총 수강신청</span>
            <span className="text-xs font-extrabold text-blue-700 font-mono">{totalEnrolled}건</span>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-amber-50/70 border border-amber-100 shadow-xs flex items-center gap-2">
            <span className="text-xs text-amber-700 font-medium">마감 임박(80%+)</span>
            <span className="text-xs font-extrabold text-amber-800 font-mono">{nearFullCoursesCount}개</span>
          </div>
          <div className="px-3.5 py-2 rounded-2xl bg-red-50/70 border border-red-100 shadow-xs flex items-center gap-2">
            <span className="text-xs text-red-600 font-medium">정원 초과(100%+)</span>
            <span className="text-xs font-extrabold text-red-700 font-mono">{fullCoursesCount}개</span>
          </div>
        </div>
      </div>

      {/* 2. 검색 및 필터 컨트롤 바 */}
      <div className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* 교과목명 / 교수명 검색 */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-zinc-400">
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
              placeholder="교과목명 또는 교수명 검색..."
              className="w-full pl-10 pr-4 py-2.5 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors placeholder-zinc-400"
            />
          </div>

          {/* 이수구분 필터 */}
          <div>
            <select
              value={selectedDivision}
              onChange={(e) => handleDivisionChange(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors cursor-pointer"
            >
              <option value="">이수구분 (전체)</option>
              {COURSE_MENU_DATA.map((item) => (
                <option key={item.category} value={item.category}>
                  {item.category}
                </option>
              ))}
            </select>
          </div>

          {/* 이수영역 필터 */}
          <div>
            <select
              value={selectedArea}
              disabled={!selectedDivision || areaOptions.length === 0}
              onChange={(e) => {
                setSelectedArea(e.target.value)
                setCurrentPage(1)
              }}
              className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-200 rounded-2xl text-xs text-zinc-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-purple-500/20 focus:border-purple-500 transition-colors cursor-pointer disabled:bg-zinc-100 disabled:text-zinc-400 disabled:cursor-not-allowed"
            >
              <option value="">이수영역 (전체)</option>
              {areaOptions.map((sub) => (
                <option key={sub} value={sub}>
                  {sub}
                </option>
              ))}
            </select>
          </div>

          {/* 정렬 버튼 & 리셋 */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleRateSortToggle}
              className={`flex-1 py-2.5 px-3 rounded-2xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                rateSortOrder
                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                  : 'bg-zinc-50 hover:bg-zinc-100 text-zinc-600 border-zinc-200'
              }`}
            >
              <span>충원율 정렬</span>
              {rateSortOrder === 'desc' && <span>(높은순 ↓)</span>}
              {rateSortOrder === 'asc' && <span>(낮은순 ↑)</span>}
              {!rateSortOrder && <span className="text-zinc-400">(기본)</span>}
            </button>

            {(searchQuery || selectedDivision || selectedArea || rateSortOrder !== 'desc') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('')
                  setSelectedDivision('')
                  setSelectedArea('')
                  setRateSortOrder('desc')
                  setCurrentPage(1)
                }}
                className="py-2.5 px-3 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-600 text-xs font-semibold transition-all cursor-pointer shrink-0"
                title="필터 초기화"
              >
                초기화
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-zinc-500 pt-1">
          <span>
            총 <strong className="text-zinc-900">{filteredAndSortedEnrollments.length}</strong>개 교과목 조회됨
          </span>
          <span className="text-[11px] text-zinc-400">
            * 교과목을 클릭하면 실시간 수강신청자 명단 및 CSV 다운로드를 이용할 수 있습니다.
          </span>
        </div>
      </div>

      {/* 3. 교과목별 수강 현황 테이블 */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-zinc-50/70 border-b border-zinc-200/80 text-zinc-500 font-semibold select-none">
                <th className="py-3.5 px-4 pl-6 w-14 text-center">번호</th>
                <th className="py-3.5 px-4 min-w-[90px]">이수구분</th>
                <th className="py-3.5 px-4 min-w-[100px]">이수영역</th>
                <th className="py-3.5 px-4 min-w-[200px]">교과목명</th>
                <th className="py-3.5 px-4 min-w-[100px]">담당교수</th>
                <th className="py-3.5 px-4 text-center min-w-[70px]">정원</th>
                <th className="py-3.5 px-4 text-center min-w-[80px]">신청 인원</th>
                <th className="py-3.5 px-4 min-w-[180px]">충원율 & 진행 현황</th>
                <th className="py-3.5 px-4 text-center min-w-[100px] pr-6">상태</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {paginatedList.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-zinc-400">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <svg className="w-8 h-8 text-zinc-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                      </svg>
                      <p>조회된 교과목 수강 현황이 없습니다.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedList.map((item, idx) => {
                  const rowNumber = (currentPage - 1) * PAGE_SIZE + idx + 1
                  const rate = Number(item.enrollment_rate) || 0
                  const isOver = rate >= 100
                  const isNear = rate >= 80 && rate < 100

                  // 진행 바 너비 제한 (최대 100%)
                  const barWidth = Math.min(100, rate)

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedCourseModal(item)}
                      className="hover:bg-purple-50/30 cursor-pointer transition-colors group"
                    >
                      {/* 순번 */}
                      <td className="py-3.5 px-4 pl-6 text-center text-zinc-400 font-mono">
                        {rowNumber}
                      </td>

                      {/* 이수구분 */}
                      <td className="py-3.5 px-4 text-zinc-600 font-medium">
                        <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 text-[11px]">
                          {item.division || '-'}
                        </span>
                      </td>

                      {/* 이수영역 */}
                      <td className="py-3.5 px-4 text-zinc-500 text-[11px]">
                        {item.area || '-'}
                      </td>

                      {/* 교과목명 */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-zinc-900 group-hover:text-purple-600 transition-colors">
                            {item.course_name}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            ({item.credits}학점)
                          </span>
                        </div>
                      </td>

                      {/* 담당교수 */}
                      <td className="py-3.5 px-4 text-zinc-700 font-medium">
                        {item.professor || '미정'}
                      </td>

                      {/* 정원 */}
                      <td className="py-3.5 px-4 text-center font-mono font-medium text-zinc-600">
                        {item.capacity}명
                      </td>

                      {/* 신청 인원 */}
                      <td className="py-3.5 px-4 text-center font-mono">
                        <span className={`font-bold ${item.enrolled_count > 0 ? 'text-purple-600' : 'text-zinc-400'}`}>
                          {item.enrolled_count}명
                        </span>
                      </td>

                      {/* 충원율 & 진행 바 */}
                      <td className="py-3.5 px-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-mono font-bold text-zinc-800">
                              {rate.toFixed(1)}%
                            </span>
                            <span className="text-[10px] text-zinc-400 font-mono">
                              {item.enrolled_count} / {item.capacity}
                            </span>
                          </div>
                          <div className="w-full h-2 bg-zinc-100 rounded-full overflow-hidden">
                            <div
                              style={{ width: `${barWidth}%` }}
                              className={`h-full rounded-full transition-all duration-300 ${
                                isOver
                                  ? 'bg-red-500'
                                  : isNear
                                  ? 'bg-amber-500'
                                  : item.enrolled_count > 0
                                  ? 'bg-purple-600'
                                  : 'bg-zinc-200'
                              }`}
                            />
                          </div>
                        </div>
                      </td>

                      {/* 상태 뱃지 */}
                      <td className="py-3.5 px-4 text-center pr-6">
                        {isOver ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-100 text-red-700 border border-red-200">
                            정원 초과
                          </span>
                        ) : isNear ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-200">
                            마감 임박
                          </span>
                        ) : item.enrolled_count > 0 ? (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-100">
                            모집 중
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] text-zinc-400 bg-zinc-50 border border-zinc-200">
                            신청 없음
                          </span>
                        )}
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

      {/* 5. 신청자 명단 모달 (클릭 시 팝업) */}
      {selectedCourseModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
            onClick={() => setSelectedCourseModal(null)}
          />

          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-zinc-200 overflow-hidden z-10 flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-150">
            {/* 모달 헤더 */}
            <div className="p-5 px-6 border-b border-zinc-100 flex items-center justify-between bg-zinc-50/60">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 rounded-md bg-purple-100 text-purple-700 text-[10px] font-bold">
                    {selectedCourseModal.division}
                  </span>
                  {selectedCourseModal.area && (
                    <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 text-[10px]">
                      {selectedCourseModal.area}
                    </span>
                  )}
                  <h3 className="text-base font-bold text-zinc-950">
                    {selectedCourseModal.course_name}
                  </h3>
                </div>
                <p className="text-xs text-zinc-500">
                  담당교수: <span className="font-semibold text-zinc-800">{selectedCourseModal.professor || '미정'}</span> · 학점: {selectedCourseModal.credits}학점 · 정원: {selectedCourseModal.capacity}명
                </p>
              </div>

              <button
                type="button"
                onClick={() => setSelectedCourseModal(null)}
                className="p-2 rounded-2xl text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition-colors cursor-pointer"
              >
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* 모달 서브 요약 & CSV 다운로드 버튼 */}
            <div className="p-4 px-6 border-b border-zinc-100 bg-white flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="text-xs font-semibold text-zinc-500">
                  신청 인원: <strong className="text-purple-600 font-mono text-sm">{selectedCourseModal.enrolled_count}명</strong>
                </span>
                <span className="text-zinc-300">|</span>
                <span className="text-xs font-semibold text-zinc-500">
                  충원율: <strong className="text-zinc-900 font-mono text-sm">{Number(selectedCourseModal.enrollment_rate).toFixed(1)}%</strong>
                </span>
              </div>

              {selectedCourseModal.students.length > 0 && (
                <button
                  type="button"
                  onClick={() => handleDownloadCsv(selectedCourseModal)}
                  className="px-3.5 py-1.5 rounded-xl bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-bold transition-all border border-purple-200 shadow-2xs flex items-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg>
                  <span>CSV 다운로드</span>
                </button>
              )}
            </div>

            {/* 모달 바디: 수강신청자 목록 */}
            <div className="p-6 overflow-y-auto space-y-3">
              {selectedCourseModal.students.length === 0 ? (
                <div className="py-16 text-center text-zinc-400 text-xs rounded-2xl bg-zinc-50 border border-zinc-100">
                  현재 수강신청(결제 완료)한 학생이 없습니다.
                </div>
              ) : (
                <div className="border border-zinc-200/80 rounded-2xl overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-zinc-50 text-zinc-500 font-semibold border-b border-zinc-200">
                        <th className="py-2.5 px-4 w-12 text-center">No</th>
                        <th className="py-2.5 px-4">이름</th>
                        <th className="py-2.5 px-4">이메일</th>
                        <th className="py-2.5 px-4 text-right pr-6">신청일시(KST)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100">
                      {selectedCourseModal.students.map((student, idx) => (
                        <tr key={`${student.email}-${idx}`} className="hover:bg-zinc-50/50">
                          <td className="py-2.5 px-4 text-center text-zinc-400 font-mono">
                            {idx + 1}
                          </td>
                          <td className="py-2.5 px-4 font-bold text-zinc-900">
                            {student.name}
                          </td>
                          <td className="py-2.5 px-4 text-zinc-600 font-mono text-[11px]">
                            {student.email}
                          </td>
                          <td className="py-2.5 px-4 text-right pr-6 text-zinc-400 font-mono text-[11px]">
                            {student.enrolled_at}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* 모달 푸터 */}
            <div className="p-4 px-6 border-t border-zinc-100 bg-zinc-50/50 flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedCourseModal(null)}
                className="px-5 py-2 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-semibold border border-zinc-200 transition-all cursor-pointer"
              >
                닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
