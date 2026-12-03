'use client'

import React, { useState, useEffect } from 'react'
import { Course } from '@/types/course'
import CourseCard from './CourseCard'
import CourseDetailModal from './CourseDetailModal'
import Pagination from './Pagination'

interface CategoryListViewProps {
  category?: string
  subCategory?: string
  searchType?: 'course' | 'professor'
  query?: string
  onBackToHome: () => void
}

export default function CategoryListView({
  category,
  subCategory,
  searchType,
  query,
  onBackToHome,
}: CategoryListViewProps) {
  const [courses, setCourses] = useState<Course[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [currentPage, setCurrentPage] = useState<number>(1)
  const [totalPages, setTotalPages] = useState<number>(1)
  const [totalCount, setTotalCount] = useState<number>(0)

  // 모달 상태
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  // 검색 조건 또는 필터가 변경되면 1페이지부터 다시 불러오기
  useEffect(() => {
    setCurrentPage(1)
  }, [category, subCategory, searchType, query])

  useEffect(() => {
    async function fetchList() {
      setLoading(true)
      try {
        const params = new URLSearchParams()
        if (subCategory) params.append('subCategory', subCategory)
        else if (category) params.append('category', category)
        if (searchType) params.append('searchType', searchType)
        if (query) params.append('query', query)
        params.append('page', currentPage.toString())

        const res = await fetch(`/api/courses?${params.toString()}`)
        const data = await res.json()

        setCourses(data.courses || [])
        setTotalPages(data.totalPages || 1)
        setTotalCount(data.totalCount || 0)
      } catch (err) {
        console.error('Failed to load category courses:', err)
      } finally {
        setLoading(false)
      }
    }

    fetchList()
  }, [category, subCategory, searchType, query, currentPage])

  // 헤더 타이틀 결정
  const titleText = query
    ? `'${query}' 검색 결과 (${searchType === 'professor' ? '담당교수' : '교과목명'})`
    : subCategory || category || '전체 교과목'

  return (
    <div className="flex flex-col gap-6">
      {/* 헤더 바 */}
      <div className="bg-white rounded-3xl p-5 border border-zinc-200/90 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToHome}
            className="p-2.5 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 transition-colors cursor-pointer"
            title="메인으로 돌아가기"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                {query ? '검색 결과' : subCategory ? '이수영역 전체보기' : '이수구분 전체보기'}
              </span>
              {(category || subCategory) && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-100 text-zinc-600">
                  {subCategory ? `${category} > ${subCategory}` : category}
                </span>
              )}
              <span className="text-xs text-zinc-400">
                총 {totalCount}개 강좌 (페이지당 24개)
              </span>
            </div>
            <h1 className="text-2xl font-bold text-zinc-950 tracking-tight mt-1">
              {titleText}
            </h1>
          </div>
        </div>

        <button
          type="button"
          onClick={onBackToHome}
          className="px-4 py-2 rounded-2xl bg-zinc-100 hover:bg-zinc-200 text-zinc-700 text-xs font-semibold transition-colors cursor-pointer"
        >
          홈으로 돌아가기
        </button>
      </div>

      {/* 강좌 카드 목록 (4개씩 6줄 = 24개 그리드) */}
      {loading ? (
        <div className="min-h-[400px] flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-3 border-zinc-300 border-t-zinc-900 rounded-full animate-spin"></div>
            <span className="text-xs text-zinc-500 font-medium">검색 결과 불러오는 중...</span>
          </div>
        </div>
      ) : courses.length === 0 ? (
        <div className="min-h-[300px] bg-white rounded-3xl border border-dashed border-zinc-300 flex flex-col items-center justify-center p-8 gap-2">
          <p className="text-zinc-600 font-medium text-sm">검색 결과가 없습니다.</p>
          <p className="text-zinc-400 text-xs">
            입력하신 검색어 또는 선택하신 이수구분/영역에 일치하는 교과목이 없습니다.
          </p>
          <button
            type="button"
            onClick={onBackToHome}
            className="mt-3 px-4 py-2 rounded-xl bg-zinc-900 text-white text-xs font-medium hover:bg-black transition-colors"
          >
            전체 추천 목록 보기
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {courses.map((course) => (
            <CourseCard
              key={course.순번}
              course={course}
              onDetail={(c) => {
                setSelectedCourse(c)
                setIsModalOpen(true)
              }}
            />
          ))}
        </div>
      )}

      {/* 페이지네이션 (하단) */}
      {!loading && (
        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={(p) => {
            setCurrentPage(p)
            window.scrollTo({ top: 0, behavior: 'smooth' })
          }}
        />
      )}

      {/* 자세히 팝업 모달 */}
      <CourseDetailModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedCourse(null)
        }}
      />
    </div>
  )
}
