'use client'

import React, { useState } from 'react'
import SidebarMenu from '@/components/SidebarMenu'
import SearchBar, { SearchFilter } from '@/components/SearchBar'
import CourseSection from '@/components/CourseSection'
import CategoryListView from '@/components/CategoryListView'
import LoginModal from '@/components/LoginModal'
import CartSheet from '@/components/CartSheet'
import ConflictModal from '@/components/ConflictModal'
import { Course } from '@/types/course'
import { useCart } from '@/context/CartContext'

interface MainLayoutClientProps {
  basicCourses: Course[]
  coreCourses: Course[]
  advancedCourses: Course[]
}

export default function MainLayoutClient({
  basicCourses,
  coreCourses,
  advancedCourses,
}: MainLayoutClientProps) {
  // 현재 뷰 상태: null이면 메인 추천 홈, 값이 있으면 카테고리/검색 결과 모드
  const [activeFilter, setActiveFilter] = useState<{
    category?: string
    subCategory?: string
    searchType?: 'course' | 'professor'
    query?: string
  } | null>(null)

  // 오른쪽 슬라이드 드로어(Sheet) 상태 & 로그인 모달 & 시간표 중복 모달 연동
  const [isCartSheetOpen, setIsCartSheetOpen] = useState(false)
  const {
    isLoginModalOpen,
    openLoginModal,
    closeLoginModal,
    conflictModalInfo,
    closeConflictModal,
  } = useCart()

  // 사이드바에서 이수영역 클릭 시
  const handleSelectSubCategory = (category: string, subCategory: string) => {
    if (!category && !subCategory) {
      setActiveFilter(null)
      return
    }
    setActiveFilter({ category, subCategory })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 섹션 제목 옆 '+' 클릭 시
  const handleViewAllSection = (category: string, subCategory?: string) => {
    setActiveFilter({ category, subCategory })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  // 상단 검색 실행 시
  const handleSearch = (filter: SearchFilter) => {
    if (!filter.query && !filter.category && !filter.subCategory) {
      setActiveFilter(null)
      return
    }
    setActiveFilter({
      category: filter.category,
      subCategory: filter.subCategory,
      searchType: filter.searchType,
      query: filter.query,
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#f4f5f7] p-4 md:p-6 flex flex-col md:flex-row gap-6 font-sans">
      {/* 좌측 사이드바 메뉴 (상단에 장바구니 카트 아이콘 및 파란색 숫자 배지 포함) */}
      <div className="shrink-0">
        <SidebarMenu
          selectedSubCategory={activeFilter?.subCategory || null}
          onSelectSubCategory={handleSelectSubCategory}
          onOpenCart={() => setIsCartSheetOpen(true)}
        />
      </div>

      {/* 우측 메인 콘텐츠 영역 (과목 리스트 페이지) */}
      <main className="flex-1 flex flex-col gap-8 min-w-0">
        {/* 상단 검색 영역 (오른쪽 상단 장바구니 링크 + 숫자 배지 포함) */}
        <SearchBar
          onSearch={handleSearch}
          initialFilter={
            activeFilter
              ? {
                  searchType: activeFilter.searchType || 'course',
                  query: activeFilter.query || '',
                  category: activeFilter.category,
                  subCategory: activeFilter.subCategory,
                }
              : null
          }
          onOpenLogin={openLoginModal}
          onOpenCart={() => setIsCartSheetOpen(true)}
        />

        {/* 1. 카테고리 또는 검색 결과 모드 (4개씩 6줄 = 24개 그리드 + 페이지네이션) */}
        {activeFilter ? (
          <CategoryListView
            category={activeFilter.category}
            subCategory={activeFilter.subCategory}
            searchType={activeFilter.searchType}
            query={activeFilter.query}
            onBackToHome={() => setActiveFilter(null)}
          />
        ) : (
          /* 2. 메인 페이지 기본 모드 (기초교양 8개 / 핵심교양 8개 / 심화교양 8개) */
          <>
            {/* 기초교양 (학문의기초) */}
            <CourseSection
              title="기초교양 (학문의기초)"
              dotColor="bg-emerald-500"
              categoryName="기초교양"
              subCategoryName="학문의기초"
              courses={basicCourses}
              onViewAll={handleViewAllSection}
            />

            {/* 핵심교양 */}
            <CourseSection
              title="핵심교양"
              dotColor="bg-blue-500"
              categoryName="핵심교양"
              courses={coreCourses}
              onViewAll={handleViewAllSection}
            />

            {/* 심화교양 */}
            <div className="pb-12">
              <CourseSection
                title="심화교양"
                dotColor="bg-purple-500"
                categoryName="심화교양"
                courses={advancedCourses}
                onViewAll={handleViewAllSection}
              />
            </div>
          </>
        )}
      </main>

      {/* 구글 로그인 팝업 모달 */}
      <LoginModal
        isOpen={isLoginModalOpen}
        onClose={closeLoginModal}
      />

      {/* 오른쪽 슬라이드형 장바구니 드로어 패널 (Sheet) */}
      <CartSheet
        isOpen={isCartSheetOpen}
        onClose={() => setIsCartSheetOpen(false)}
      />

      {/* 시간표 중복 안내 팝업 모달 */}
      <ConflictModal
        isOpen={!!conflictModalInfo}
        onClose={closeConflictModal}
        targetCourseName={conflictModalInfo?.targetCourse.교과목명 || ''}
        conflictingCourseName={conflictModalInfo?.conflictingCourse.교과목명 || ''}
        targetSchedule={
          conflictModalInfo?.targetCourse['시간표(시간)'] ||
          conflictModalInfo?.targetCourse['시간표(교시)']
        }
        conflictingSchedule={
          conflictModalInfo?.conflictingCourse['시간표(시간)'] ||
          conflictModalInfo?.conflictingCourse['시간표(교시)']
        }
      />
    </div>
  )
}
