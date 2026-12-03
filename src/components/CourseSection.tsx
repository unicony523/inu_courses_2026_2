'use client'

import React, { useState } from 'react'
import { Course } from '@/types/course'
import CourseCard from './CourseCard'
import CourseDetailModal from './CourseDetailModal'

interface CourseSectionProps {
  title: string
  dotColor: string
  categoryName: string
  subCategoryName?: string
  courses: Course[]
  onViewAll: (category: string, subCategory?: string) => void
}

export default function CourseSection({
  title,
  dotColor,
  categoryName,
  subCategoryName,
  courses,
  onViewAll,
}: CourseSectionProps) {
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleOpenDetail = (course: Course) => {
    setSelectedCourse(course)
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setSelectedCourse(null)
  }

  return (
    <section className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <span className={`w-2.5 h-2.5 rounded-full ${dotColor}`}></span>
          <h2 className="text-lg font-bold text-zinc-900 tracking-tight">
            {title}
          </h2>

          {/* '+' 기호 전체보기 링크 버튼 */}
          <button
            type="button"
            onClick={() => onViewAll(categoryName, subCategoryName)}
            className="w-6 h-6 rounded-full bg-zinc-200/80 hover:bg-zinc-900 text-zinc-600 hover:text-white flex items-center justify-center transition-all cursor-pointer font-bold text-sm shadow-xs"
            title={`${title} 전체보기`}
          >
            +
          </button>

          <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-200/80 text-zinc-600 font-medium">
            추천 강의 {courses.length}건
          </span>
        </div>

        <button
          type="button"
          onClick={() => onViewAll(categoryName, subCategoryName)}
          className="text-xs text-zinc-500 hover:text-zinc-900 font-medium flex items-center gap-1 cursor-pointer transition-colors"
        >
          <span>더보기</span>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {courses.map((course) => (
          <CourseCard
            key={course.순번}
            course={course}
            onDetail={handleOpenDetail}
          />
        ))}
      </div>

      {/* 자세히 팝업 모달 */}
      <CourseDetailModal
        course={selectedCourse}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
      />
    </section>
  )
}
