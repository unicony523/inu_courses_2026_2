'use client'

import React, { useState } from 'react'
import { COURSE_MENU_DATA } from '@/constants/courseMenu'
import { useCart } from '@/context/CartContext'

interface SidebarMenuProps {
  selectedSubCategory?: string | null
  onSelectSubCategory?: (category: string, subCategory: string) => void
  onOpenCart?: () => void
}

export default function SidebarMenu({
  selectedSubCategory,
  onSelectSubCategory,
  onOpenCart,
}: SidebarMenuProps) {
  const { totalCount } = useCart()

  // 카테고리 펼침/접힘 상태
  const [openCategories, setOpenCategories] = useState<Record<string, boolean>>({
    핵심교양: true,
    심화교양: true,
    기초교양: true,
  })

  const toggleCategory = (cat: string) => {
    setOpenCategories((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }))
  }

  const handleSubClick = (category: string, sub: string) => {
    if (onSelectSubCategory) {
      onSelectSubCategory(category, sub)
    }
  }

  return (
    <aside className="w-64 h-full min-h-[calc(100vh-2rem)] bg-[#171717] text-[#e5e5e5] rounded-3xl p-4 flex flex-col justify-between border border-[#2b2b2b] shadow-2xl select-none sticky top-4">
      <div className="flex flex-col gap-4">
        {/* 상단 헤더: Menu 타이틀 + 우측 장바구니 카트 버튼 */}
        <div className="flex items-center justify-between px-2 pt-1 pb-3 border-b border-[#292929]">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-sm tracking-wide text-white">Menu</span>
          </div>

          <div className="flex items-center gap-2">
            {/* 장바구니 카트 모양 버튼 + 파란색 동그라미 숫자 뱃지 */}
            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-2 rounded-xl text-[#b5b5b5] hover:text-white hover:bg-[#262626] transition-colors cursor-pointer"
              title="장바구니 보기"
              aria-label="Shopping Cart"
            >
              {/* 장바구니 카트 아이콘 */}
              <svg
                width="19"
                height="19"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="9" cy="21" r="1" />
                <circle cx="20" cy="21" r="1" />
                <path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6" />
              </svg>

              {/* 카트 위에 파란색 동그라미 안에 숫자 표시 */}
              {totalCount > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 bg-blue-600 text-white text-[10px] font-bold rounded-full flex items-center justify-center shadow-md animate-in zoom-in-75 duration-150">
                  {totalCount > 99 ? '99+' : totalCount}
                </span>
              )}
            </button>

            {/* 사이드바 메뉴 토글 아이콘 */}
            <button 
              type="button"
              className="p-1 rounded-md text-[#888888] hover:text-white hover:bg-[#262626] transition-colors"
              aria-label="Toggle menu"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="9" x2="20" y2="9" />
                <line x1="4" y1="15" x2="20" y2="15" />
              </svg>
            </button>
          </div>
        </div>

        {/* 메뉴 목록 영역 */}
        <div className="flex flex-col gap-3">
          <div className="px-2 text-[11px] font-medium text-[#737373] tracking-wider uppercase">
            Courses by Category
          </div>

          <div className="flex flex-col gap-2">
            {COURSE_MENU_DATA.map((item) => {
              const isOpen = !!openCategories[item.category]

              return (
                <div key={item.id} className="flex flex-col">
                  {/* 상위 메뉴 (이수구분) 카드 형태 */}
                  <button
                    onClick={() => toggleCategory(item.category)}
                    className="w-full flex items-center justify-between px-3.5 py-3 rounded-2xl border transition-all text-left bg-[#1b1b1b] border-[#262626] text-[#b5b5b5] hover:bg-[#222222] hover:text-white"
                  >
                    <div className="flex flex-col">
                      <span className="text-[10px] text-[#737373] font-medium tracking-tight">이수구분</span>
                      <span className="text-sm font-semibold tracking-tight text-white mt-0.5">
                        {item.category}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#2a2a2a] text-[#a0a0a0] font-mono">
                        {item.subCategories.length}
                      </span>
                      <svg
                        className={`w-3.5 h-3.5 text-[#888888] transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth="2.5"
                      >
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                      </svg>
                    </div>
                  </button>

                  {/* 하위 메뉴 (이수영역) */}
                  {isOpen && (
                    <div className="ml-2 pl-3 mt-1.5 mb-1 border-l border-[#2e2e2e] flex flex-col gap-1 py-0.5 animate-in fade-in slide-in-from-top-1 duration-150">
                      {item.subCategories.map((sub) => {
                        const isSubActive = selectedSubCategory === sub

                        return (
                          <button
                            key={sub}
                            onClick={() => handleSubClick(item.category, sub)}
                            className={`w-full flex items-center justify-between text-left px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                              isSubActive
                                ? 'bg-white text-black font-semibold shadow-sm'
                                : 'text-[#9c9c9c] hover:bg-[#242424] hover:text-white'
                            }`}
                          >
                            <span className="truncate">{sub}</span>
                            {isSubActive ? (
                              <span className="w-1.5 h-1.5 rounded-full bg-black"></span>
                            ) : (
                              <svg className="w-3 h-3 text-[#555555] opacity-0 group-hover:opacity-100" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                              </svg>
                            )}
                          </button>
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* 하단 푸터 / 컨트롤 영역 */}
      <div className="flex flex-col gap-2 pt-4 border-t border-[#262626]">
        {selectedSubCategory && (
          <div className="flex items-center justify-between px-3 py-2.5 rounded-2xl bg-[#1d1d1d] border border-[#2b2b2b] text-xs">
            <div className="flex flex-col">
              <span className="text-[10px] text-[#737373]">선택된 이수영역</span>
              <span className="text-white font-medium truncate max-w-[140px]">
                {selectedSubCategory}
              </span>
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]"></span>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            if (onSelectSubCategory) {
              onSelectSubCategory('', '')
            }
          }}
          className="w-full py-2.5 px-3 rounded-2xl bg-[#242424] hover:bg-[#2b2b2b] text-[#cccccc] hover:text-white text-xs font-medium text-center border border-[#333333] transition-all cursor-pointer"
        >
          메인 추천목록으로 (홈)
        </button>
      </div>
    </aside>
  )
}
