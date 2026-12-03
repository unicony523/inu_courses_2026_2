'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { COURSE_MENU_DATA } from '@/constants/courseMenu'
import { useAuth } from '@/context/AuthContext'
import { useCart } from '@/context/CartContext'
import UserProfilePopover from './UserProfilePopover'

export interface SearchFilter {
  searchType: 'course' | 'professor'
  query: string
  category?: string
  subCategory?: string
}

interface SearchBarProps {
  onSearch?: (filter: SearchFilter) => void
  initialFilter?: SearchFilter | null
  onOpenLogin?: () => void
  onOpenCart?: () => void
}

export default function SearchBar({
  onSearch,
  initialFilter,
  onOpenLogin,
  onOpenCart,
}: SearchBarProps) {
  const router = useRouter()
  const { user } = useAuth()
  const { cartCount } = useCart()

  const [searchType, setSearchType] = useState<'course' | 'professor'>(
    initialFilter?.searchType || 'course'
  )
  const [selectedCategory, setSelectedCategory] = useState<string>(
    initialFilter?.category || ''
  )
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>(
    initialFilter?.subCategory || ''
  )
  const [queryText, setQueryText] = useState<string>(initialFilter?.query || '')

  // 선택된 이수구분에 해당하는 이수영역 옵션들
  const currentCategoryData = COURSE_MENU_DATA.find(
    (item) => item.category === selectedCategory
  )
  const subCategoryOptions = currentCategoryData?.subCategories || []

  const handleSearchSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault()
    if (onSearch) {
      onSearch({
        searchType,
        query: queryText.trim(),
        category: selectedCategory || undefined,
        subCategory: selectedSubCategory || undefined,
      })
    }
  }

  const handleReset = () => {
    setSearchType('course')
    setSelectedCategory('')
    setSelectedSubCategory('')
    setQueryText('')
    if (onSearch) {
      onSearch({
        searchType: 'course',
        query: '',
      })
    }
  }

  return (
    <form
      onSubmit={handleSearchSubmit}
      className="w-full bg-white rounded-3xl p-5 border border-zinc-200/80 shadow-sm flex flex-col gap-4"
    >
      {/* 상단 바: 좌측 타이틀 & 우측 장바구니 링크 및 로그인/프로필 */}
      <div className="flex items-center justify-between pb-1">
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full bg-blue-600"></div>
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
            강의 검색
          </span>
          <span className="text-xs text-zinc-400 hidden sm:inline ml-2">
            교과목명 또는 교수명 일부 검색
          </span>
        </div>

        {/* 오른쪽 상단 액션 영역: 장바구니 링크 (숫자 배지 포함) + 로그인/프로필 */}
        <div className="flex items-center gap-2.5">
          {(queryText || selectedCategory || selectedSubCategory) && (
            <button
              type="button"
              onClick={handleReset}
              className="text-[11px] text-zinc-400 hover:text-zinc-700 underline cursor-pointer mr-1"
            >
              조건 초기화
            </button>
          )}

          {/* 오른쪽 상단 '장바구니' 링크 (숫자 배지 포함) */}
          <button
            type="button"
            onClick={onOpenCart}
            className="text-xs font-semibold text-zinc-700 hover:text-black px-3 py-1.5 rounded-full border border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95 relative"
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

          {/* 결제하기 버튼 (/checkout 페이지로 이동) */}
          <button
            type="button"
            onClick={() => {
              if (!user) {
                onOpenLogin?.()
                return
              }
              if (cartCount === 0) {
                onOpenCart?.()
                return
              }
              router.push('/checkout')
            }}
            className="text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 px-3.5 py-1.5 rounded-full transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
            </svg>
            <span>결제하기</span>
          </button>

          {/* 유저 프로필 팝오버 또는 로그인 버튼 */}
          {user ? (
            <UserProfilePopover />
          ) : (
            <button
              type="button"
              onClick={(e) => {
                e.preventDefault()
                onOpenLogin?.()
              }}
              className="text-xs font-semibold text-zinc-700 hover:text-black px-3.5 py-1.5 rounded-full border border-zinc-200 hover:border-zinc-400 hover:bg-zinc-50 transition-all flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
            >
              <svg className="w-3.5 h-3.5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <span>로그인</span>
            </button>
          )}
        </div>
      </div>

      {/* 검색 바 컨트롤 그룹 */}
      <div className="flex flex-col md:flex-row items-center gap-3">
        {/* 검색 대상 옵션 (교과목명 vs 교수명) */}
        <div className="w-full md:w-36 relative shrink-0">
          <select
            value={searchType}
            onChange={(e) => setSearchType(e.target.value as 'course' | 'professor')}
            className="w-full h-11 pl-3.5 pr-8 bg-zinc-50 hover:bg-zinc-100/80 text-zinc-800 text-xs font-semibold rounded-2xl border border-zinc-200 transition-colors appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
          >
            <option value="course">교과목명 검색</option>
            <option value="professor">담당교수명 검색</option>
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
            }}
            className="w-full h-11 pl-3.5 pr-8 bg-zinc-50 hover:bg-zinc-100/80 text-zinc-800 text-xs font-medium rounded-2xl border border-zinc-200 transition-colors appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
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
            onChange={(e) => setSelectedSubCategory(e.target.value)}
            disabled={!selectedCategory}
            className={`w-full h-11 pl-3.5 pr-8 text-xs font-medium rounded-2xl border transition-colors appearance-none focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400 ${
              selectedCategory
                ? 'bg-zinc-50 hover:bg-zinc-100/80 text-zinc-800 border-zinc-200 cursor-pointer'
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

        {/* 검색어 텍스트 입력창 */}
        <div className="w-full flex-1 relative">
          <div className="absolute inset-y-0 left-3.5 flex items-center pointer-events-none text-zinc-400">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder={
              searchType === 'professor'
                ? '교수명을 입력하세요 (예: 윤영규, 송윤진...)'
                : '교과목명 일부를 입력하세요 (예: 미학, 정치, 코딩...)'
            }
            className="w-full h-11 pl-10 pr-4 bg-zinc-50 hover:bg-zinc-100/80 text-zinc-900 text-xs rounded-2xl border border-zinc-200 placeholder-zinc-400 transition-colors focus:bg-white focus:outline-none focus:ring-2 focus:ring-zinc-900/10 focus:border-zinc-400"
          />
        </div>

        {/* 검색 버튼 */}
        <button
          type="submit"
          className="w-full md:w-auto h-11 px-6 bg-[#171717] hover:bg-black text-white text-xs font-semibold rounded-2xl transition-all shadow-sm flex items-center justify-center gap-2 cursor-pointer shrink-0 active:scale-[0.98]"
        >
          <span>검색</span>
        </button>
      </div>
    </form>
  )
}
