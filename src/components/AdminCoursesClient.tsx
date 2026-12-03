'use client'

import React, { useState, useMemo } from 'react'
import { Course } from '@/types/course'
import { COURSE_MENU_DATA } from '@/constants/courseMenu'
import Pagination from '@/components/Pagination'
import CourseFormModal from '@/components/CourseFormModal'
import { useToast } from '@/context/ToastContext'

interface AdminCoursesClientProps {
  initialCourses: Course[]
}

type SortField = '교과목명' | '학점' | '수강가격'
type SortOrder = 'asc' | 'desc'

export default function AdminCoursesClient({ initialCourses }: AdminCoursesClientProps) {
  const { showToast } = useToast()
  const [courses, setCourses] = useState<Course[]>(initialCourses)

  // 모달 상태
  const [isFormModalOpen, setIsFormModalOpen] = useState(false)
  const [courseToEdit, setCourseToEdit] = useState<Course | null>(null)

  // 삭제 확인 모달 상태
  const [courseToDelete, setCourseToDelete] = useState<Course | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // 검색 및 필터 상태
  const [searchQuery, setSearchQuery] = useState('')
  const [searchType, setSearchType] = useState<'all' | 'name' | 'professor'>('all')
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>('')

  // 정렬 상태
  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc')

  // 페이지네이션 (페이지당 20개)
  const [currentPage, setCurrentPage] = useState(1)
  const PAGE_SIZE = 20

  // 선택된 이수구분에 따른 이수영역 옵션
  const currentCategoryData = COURSE_MENU_DATA.find(
    (item) => item.category === selectedCategory
  )
  const subCategoryOptions = currentCategoryData?.subCategories || []

  // 정렬 핸들러
  const handleSort = (field: SortField) => {
    if (sortField === field) {
      if (sortOrder === 'asc') {
        setSortOrder('desc')
      } else {
        setSortField(null)
        setSortOrder('asc')
      }
    } else {
      setSortField(field)
      setSortOrder('asc')
    }
    setCurrentPage(1)
  }

  // 필터링 및 정렬 처리
  const filteredAndSortedCourses = useMemo(() => {
    let result = [...courses]

    // 1. 텍스트 검색 필터
    const query = searchQuery.trim().toLowerCase()
    if (query) {
      result = result.filter((course) => {
        const name = (course['교과목명'] || '').toLowerCase()
        const prof = (course['담당교수'] || '').toLowerCase()

        if (searchType === 'name') return name.includes(query)
        if (searchType === 'professor') return prof.includes(query)
        return name.includes(query) || prof.includes(query)
      })
    }

    // 2. 이수구분 필터
    if (selectedCategory) {
      result = result.filter((course) => course['이수구분'] === selectedCategory)
    }

    // 3. 이수영역 필터
    if (selectedSubCategory) {
      result = result.filter((course) => course['이수영역'] === selectedSubCategory)
    }

    // 4. 정렬 적용
    if (sortField) {
      result.sort((a, b) => {
        let valA: any = a[sortField] ?? ''
        let valB: any = b[sortField] ?? ''

        if (typeof valA === 'string') {
          const comp = valA.localeCompare(valB, 'ko')
          return sortOrder === 'asc' ? comp : -comp
        }

        const numA = Number(valA)
        const numB = Number(valB)
        return sortOrder === 'asc' ? numA - numB : numB - numA
      })
    }

    return result
  }, [courses, searchQuery, searchType, selectedCategory, selectedSubCategory, sortField, sortOrder])

  // 페이지네이션 슬라이스
  const totalPages = Math.ceil(filteredAndSortedCourses.length / PAGE_SIZE)
  const displayedCourses = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredAndSortedCourses.slice(start, start + PAGE_SIZE)
  }, [filteredAndSortedCourses, currentPage])

  // 등록/수정 성공 핸들러
  const handleSaveSuccess = (savedCourse: Course, isEdit: boolean) => {
    if (isEdit) {
      setCourses((prev) =>
        prev.map((c) => (c.순번 === savedCourse.순번 ? savedCourse : c))
      )
      showToast(`'${savedCourse.교과목명}' 교과목이 수정되었습니다.`, 'success')
    } else {
      setCourses((prev) => [savedCourse, ...prev])
      showToast(`'${savedCourse.교과목명}' 교과목이 새로 등록되었습니다.`, 'success')
      setCurrentPage(1)
    }
  }

  // 삭제 확정 실행
  const handleConfirmDelete = async () => {
    if (!courseToDelete || isDeleting) return

    setIsDeleting(true)
    try {
      const res = await fetch(`/api/admin/courses?id=${courseToDelete.순번}`, {
        method: 'DELETE',
      })
      const data = await res.json()

      if (!res.ok || !data.success) {
        showToast(data.error || '교과목 삭제에 실패했습니다.', 'error')
        return
      }

      setCourses((prev) => prev.filter((c) => c.순번 !== courseToDelete.순번))
      showToast(`'${courseToDelete.교과목명}' 교과목이 삭제되었습니다.`, 'success')
      setCourseToDelete(null)
    } catch (err: any) {
      showToast(err.message || '삭제 중 오류가 발생했습니다.', 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  // 정렬 아이콘 렌더러
  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return (
        <svg className="w-3.5 h-3.5 text-zinc-300 group-hover:text-zinc-500 transition-colors" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      )
    }
    return sortOrder === 'asc' ? (
      <svg className="w-3.5 h-3.5 text-purple-600 font-bold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-3.5 h-3.5 text-purple-600 font-bold" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
      </svg>
    )
  }

  return (
    <div className="space-y-5">
      {/* 1. 상단 컨트롤 바: 타이틀, 통계 카운트 & '+ 교과목 추가' 버튼 */}
      <div className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-zinc-950 tracking-tight">
              교과목 관리
            </h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
              전체 {courses.length}개
            </span>
          </div>
          <p className="text-xs text-zinc-400 mt-1">
            등록된 수강 교과목의 정보, 정원, 학점 및 가격을 등록·수정·삭제할 수 있습니다.
          </p>
        </div>

        {/* '+ 교과목 추가' 버튼 */}
        <button
          type="button"
          onClick={() => {
            setCourseToEdit(null)
            setIsFormModalOpen(true)
          }}
          className="px-5 py-2.5 rounded-2xl bg-[#171717] hover:bg-black text-white text-xs font-semibold transition-all shadow-sm flex items-center gap-2 cursor-pointer active:scale-95 shrink-0"
        >
          <svg className="w-4 h-4 text-purple-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
          </svg>
          <span>교과목 추가</span>
        </button>
      </div>

      {/* 2. 검색 및 필터 컨트롤 바 */}
      <div className="bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-xs flex flex-col md:flex-row items-center gap-3">
        {/* 검색 대상 셀렉트 */}
        <div className="w-full md:w-36 relative shrink-0">
          <select
            value={searchType}
            onChange={(e) => {
              setSearchType(e.target.value as any)
              setCurrentPage(1)
            }}
            className="w-full h-11 pl-3.5 pr-8 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-semibold rounded-2xl border border-zinc-200 transition-colors appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
          >
            <option value="all">전체 검색</option>
            <option value="name">교과목명 검색</option>
            <option value="professor">담당교수 검색</option>
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* 이수구분 셀렉트 */}
        <div className="w-full md:w-40 relative shrink-0">
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value)
              setSelectedSubCategory('')
              setCurrentPage(1)
            }}
            className="w-full h-11 pl-3.5 pr-8 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-medium rounded-2xl border border-zinc-200 transition-colors appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
          >
            <option value="">이수구분 (전체)</option>
            {COURSE_MENU_DATA.map((item) => (
              <option key={item.id} value={item.category}>
                {item.category}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* 이수영역 셀렉트 */}
        <div className="w-full md:w-44 relative shrink-0">
          <select
            value={selectedSubCategory}
            onChange={(e) => {
              setSelectedSubCategory(e.target.value)
              setCurrentPage(1)
            }}
            disabled={!selectedCategory}
            className={`w-full h-11 pl-3.5 pr-8 text-xs font-medium rounded-2xl border transition-colors appearance-none focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 ${
              selectedCategory
                ? 'bg-zinc-50 hover:bg-zinc-100 text-zinc-800 border-zinc-200 cursor-pointer'
                : 'bg-zinc-100 text-zinc-400 border-zinc-200 cursor-not-allowed'
            }`}
          >
            <option value="">이수영역 (전체)</option>
            {subCategoryOptions.map((sub) => (
              <option key={sub} value={sub}>
                {sub}
              </option>
            ))}
          </select>
          <div className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-zinc-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* 검색 텍스트 입력창 */}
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
            placeholder="교과목명 또는 교수명을 입력하세요..."
            className="w-full h-11 pl-10 pr-4 bg-zinc-50 hover:bg-zinc-100 text-zinc-900 text-xs rounded-2xl border border-zinc-200 placeholder-zinc-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
          />
        </div>

        {/* 초기화 버튼 */}
        {(searchQuery || selectedCategory || selectedSubCategory || sortField) && (
          <button
            type="button"
            onClick={() => {
              setSearchQuery('')
              setSearchType('all')
              setSelectedCategory('')
              setSelectedSubCategory('')
              setSortField(null)
              setCurrentPage(1)
            }}
            className="h-11 px-4 text-xs font-semibold text-zinc-500 hover:text-zinc-900 bg-zinc-100 hover:bg-zinc-200 rounded-2xl transition-colors cursor-pointer shrink-0"
          >
            초기화
          </button>
        )}
      </div>

      {/* 3. 교과목 목록 테이블 카드 */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50/70 text-zinc-500 font-semibold select-none">
                <th className="py-3.5 px-4 text-center w-16">순번</th>
                <th className="py-3.5 px-4 w-28">이수구분</th>
                <th className="py-3.5 px-4 w-32">이수영역</th>
                {/* 정렬 헤더: 교과목명 */}
                <th
                  onClick={() => handleSort('교과목명')}
                  className="py-3.5 px-4 cursor-pointer hover:bg-zinc-100/70 transition-colors group"
                >
                  <div className="flex items-center gap-1.5">
                    <span>교과목명</span>
                    {renderSortIcon('교과목명')}
                  </div>
                </th>
                <th className="py-3.5 px-4 w-28">담당교수</th>
                {/* 정렬 헤더: 학점 */}
                <th
                  onClick={() => handleSort('학점')}
                  className="py-3.5 px-4 text-center w-20 cursor-pointer hover:bg-zinc-100/70 transition-colors group"
                >
                  <div className="flex items-center justify-center gap-1">
                    <span>학점</span>
                    {renderSortIcon('학점')}
                  </div>
                </th>
                <th className="py-3.5 px-4 text-center w-20">정원</th>
                {/* 정렬 헤더: 수강가격 */}
                <th
                  onClick={() => handleSort('수강가격')}
                  className="py-3.5 px-4 text-right w-28 cursor-pointer hover:bg-zinc-100/70 transition-colors group"
                >
                  <div className="flex items-center justify-end gap-1">
                    <span>수강가격</span>
                    {renderSortIcon('수강가격')}
                  </div>
                </th>
                <th className="py-3.5 px-4 text-center w-28">관리</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {displayedCourses.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-16 text-center text-zinc-400">
                    검색 조건에 일치하는 교과목이 없습니다.
                  </td>
                </tr>
              ) : (
                displayedCourses.map((course) => (
                  <tr
                    key={course.순번}
                    className="hover:bg-zinc-50/80 transition-colors group"
                  >
                    {/* 순번 */}
                    <td className="py-3.5 px-4 text-center font-mono text-zinc-400 text-[11px]">
                      {course.순번}
                    </td>

                    {/* 이수구분 */}
                    <td className="py-3.5 px-4">
                      <span className="font-semibold text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded-md text-[11px]">
                        {course.이수구분 || '-'}
                      </span>
                    </td>

                    {/* 이수영역 */}
                    <td className="py-3.5 px-4 text-zinc-500 truncate max-w-[130px]" title={course.이수영역}>
                      {course.이수영역 || '-'}
                    </td>

                    {/* 교과목명 */}
                    <td className="py-3.5 px-4 font-bold text-zinc-900 group-hover:text-purple-600 transition-colors">
                      <div className="flex items-center gap-2">
                        <span className="truncate max-w-[240px]" title={course.교과목명}>
                          {course.교과목명}
                        </span>
                        {course['학수번호'] && (
                          <span className="font-mono text-[10px] text-zinc-400 font-normal hidden lg:inline">
                            [{course.학수번호}]
                          </span>
                        )}
                      </div>
                    </td>

                    {/* 담당교수 */}
                    <td className="py-3.5 px-4 text-zinc-600 font-medium truncate max-w-[110px]" title={course.담당교수}>
                      {course.담당교수 || '미정'}
                    </td>

                    {/* 학점 */}
                    <td className="py-3.5 px-4 text-center font-bold text-emerald-600">
                      {course.학점}
                    </td>

                    {/* 정원 */}
                    <td className="py-3.5 px-4 text-center text-zinc-500 font-medium">
                      {course.정원 ? `${course.정원}명` : '-'}
                    </td>

                    {/* 수강가격 */}
                    <td className="py-3.5 px-4 text-right font-bold text-blue-600 font-mono">
                      {course.수강가격 ? `${Number(course.수강가격).toLocaleString()}원` : '0원'}
                    </td>

                    {/* 관리(수정/삭제) */}
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setCourseToEdit(course)
                            setIsFormModalOpen(true)
                          }}
                          className="px-2.5 py-1 rounded-lg bg-zinc-100 hover:bg-zinc-200 text-zinc-700 font-semibold text-[11px] transition-colors cursor-pointer"
                        >
                          수정
                        </button>
                        <button
                          type="button"
                          onClick={() => setCourseToDelete(course)}
                          className="px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 font-semibold text-[11px] transition-colors cursor-pointer"
                        >
                          삭제
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* 4. 하단 페이지네이션 및 현황 안내 */}
        <div className="p-4 px-6 border-t border-zinc-100 flex flex-col sm:flex-row items-center justify-between gap-3 bg-zinc-50/40">
          <span className="text-xs text-zinc-400">
            검색 결과 총 <strong className="text-zinc-800 font-semibold">{filteredAndSortedCourses.length}</strong>개 교과목 (페이지당 20개)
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

      {/* 등록/수정 모달 */}
      <CourseFormModal
        isOpen={isFormModalOpen}
        onClose={() => {
          setIsFormModalOpen(false)
          setCourseToEdit(null)
        }}
        onSuccess={handleSaveSuccess}
        courseToEdit={courseToEdit}
      />

      {/* 삭제 확인 모달 */}
      {courseToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-zinc-100 text-center animate-in zoom-in-95 duration-150">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 mx-auto mb-3 flex items-center justify-center">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
            </div>

            <h3 className="text-base font-bold text-zinc-900 mb-1">
              교과목을 정말 삭제하시겠습니까?
            </h3>
            <p className="text-xs text-zinc-500 mb-5 leading-relaxed">
              [<strong>{courseToDelete.교과목명}</strong>] 교과목을 시스템에서 완전히 삭제합니다. 단, 기존 주문 이력이 있는 교과목은 삭제할 수 없습니다.
            </p>

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setCourseToDelete(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-all cursor-pointer"
              >
                취소
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-all cursor-pointer shadow-sm flex items-center justify-center gap-1.5"
              >
                {isDeleting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>삭제 중...</span>
                  </>
                ) : (
                  <span>삭제 확인</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
