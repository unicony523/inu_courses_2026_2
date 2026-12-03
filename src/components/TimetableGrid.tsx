'use client'

import React, { useMemo } from 'react'
import { Course } from '@/types/course'
import { parseSchedule, TimeSlot } from '@/lib/utils/schedule'

interface TimetableGridProps {
  courses: Course[]
}

// 교과목마다 구분되는 세련된 소프트 파스텔 컬러 팔레트
const COURSE_COLORS = [
  { bg: 'bg-blue-500/15', border: 'border-blue-400', text: 'text-blue-900', badge: 'bg-blue-600' },
  { bg: 'bg-emerald-500/15', border: 'border-emerald-400', text: 'text-emerald-900', badge: 'bg-emerald-600' },
  { bg: 'bg-purple-500/15', border: 'border-purple-400', text: 'text-purple-900', badge: 'bg-purple-600' },
  { bg: 'bg-amber-500/15', border: 'border-amber-400', text: 'text-amber-900', badge: 'bg-amber-600' },
  { bg: 'bg-rose-500/15', border: 'border-rose-400', text: 'text-rose-900', badge: 'bg-rose-600' },
  { bg: 'bg-indigo-500/15', border: 'border-indigo-400', text: 'text-indigo-900', badge: 'bg-indigo-600' },
  { bg: 'bg-teal-500/15', border: 'border-teal-400', text: 'text-teal-900', badge: 'bg-teal-600' },
  { bg: 'bg-orange-500/15', border: 'border-orange-400', text: 'text-orange-900', badge: 'bg-orange-600' },
]

const DAYS = ['월', '화', '수', '목', '금']
const START_HOUR = 9 // 09:00
const END_HOUR = 18 // 18:00
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60 // 540분
const HOURS = Array.from({ length: END_HOUR - START_HOUR }, (_, i) => START_HOUR + i) // 9 ~ 17시

interface TimetableBlock {
  courseId: number
  courseName: string
  classroom: string
  day: string
  topPercent: number
  heightPercent: number
  colorIndex: number
  timeText: string
}

export default function TimetableGrid({ courses }: TimetableGridProps) {
  // 교과목별 고유 색상 매핑 및 시간표 블록 계산
  const { blocks, courseColorMap } = useMemo(() => {
    const colorMap = new Map<number, number>()
    courses.forEach((c, idx) => {
      colorMap.set(c.순번, idx % COURSE_COLORS.length)
    })

    const computedBlocks: TimetableBlock[] = []

    courses.forEach((course) => {
      const slots: TimeSlot[] = parseSchedule(
        course['시간표(시간)'] || course['시간표(교시)']
      )
      const colorIdx = colorMap.get(course.순번) || 0

      // 연속된 동일 요일 슬롯 묶기 또는 개별 슬롯 블록 생성
      slots.forEach((slot) => {
        if (!DAYS.includes(slot.day)) return

        // 09:00 이전 또는 18:00 이후 클램핑
        const start = Math.max(START_HOUR * 60, slot.startMinutes)
        const end = Math.min(END_HOUR * 60, slot.endMinutes)

        if (end <= start) return

        const topPercent = ((start - START_HOUR * 60) / TOTAL_MINUTES) * 100
        const heightPercent = ((end - start) / TOTAL_MINUTES) * 100

        computedBlocks.push({
          courseId: course.순번,
          courseName: course.교과목명,
          classroom: course.강의실 ? course.강의실.split(' ')[0] : '',
          day: slot.day,
          topPercent,
          heightPercent,
          colorIndex: colorIdx,
          timeText: slot.rawText,
        })
      })
    })

    return { blocks: computedBlocks, courseColorMap: colorMap }
  }, [courses])

  return (
    <div className="flex flex-col gap-4">
      {/* 주간 시간표 컨테이너 */}
      <div className="w-full bg-white rounded-2xl border border-zinc-200 overflow-hidden shadow-xs select-none">
        {/* 요일 헤더 */}
        <div className="grid grid-cols-6 border-b border-zinc-200 bg-zinc-50/80 text-center py-2 text-xs font-bold text-zinc-700">
          <div className="text-[11px] text-zinc-400 font-medium">시간</div>
          {DAYS.map((day) => (
            <div key={day} className="border-l border-zinc-200/80">
              {day}
            </div>
          ))}
        </div>

        {/* 시간표 본문 그리드 */}
        <div className="grid grid-cols-6 relative">
          {/* 좌측 시간 축 (09:00 ~ 18:00) */}
          <div className="flex flex-col text-[10px] text-zinc-400 font-mono text-center divide-y divide-zinc-100 bg-zinc-50/40">
            {HOURS.map((h) => (
              <div key={h} className="h-14 flex items-start justify-center pt-1.5">
                {String(h).padStart(2, '0')}:00
              </div>
            ))}
          </div>

          {/* 5개 요일 컬럼 (월~금) */}
          {DAYS.map((day) => {
            const dayBlocks = blocks.filter((b) => b.day === day)

            return (
              <div
                key={day}
                className="relative border-l border-zinc-200/80 divide-y divide-zinc-100 bg-white"
              >
                {/* 1시간 간격 배경선 */}
                {HOURS.map((h) => (
                  <div key={h} className="h-14 hover:bg-zinc-50/40 transition-colors" />
                ))}

                {/* 해당 요일에 배치된 교과목 블록들 */}
                {dayBlocks.map((block, idx) => {
                  const style = COURSE_COLORS[block.colorIndex]

                  return (
                    <div
                      key={`${block.courseId}-${idx}`}
                      style={{
                        top: `${block.topPercent}%`,
                        height: `${block.heightPercent}%`,
                      }}
                      className={`absolute inset-x-0.5 rounded-xl border p-1.5 shadow-xs overflow-hidden transition-all z-10 flex flex-col justify-between ${style.bg} ${style.border} ${style.text}`}
                      title={`${block.courseName} (${block.classroom})\n${block.timeText}`}
                    >
                      <div className="min-w-0">
                        <span className="block text-[11px] font-extrabold truncate leading-tight">
                          {block.courseName}
                        </span>
                        {block.classroom && (
                          <span className="block text-[9px] opacity-80 truncate leading-tight mt-0.5">
                            {block.classroom}
                          </span>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )
          })}
        </div>
      </div>

      {/* 하단 범례 (Legend) */}
      {courses.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {courses.map((course) => {
            const colorIdx = courseColorMap.get(course.순번) || 0
            const style = COURSE_COLORS[colorIdx]

            return (
              <div
                key={course.순번}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-white border border-zinc-200/90 text-xs shadow-2xs"
              >
                <span className={`w-2 h-2 rounded-full ${style.badge}`}></span>
                <span className="font-medium text-zinc-800 text-[11px] truncate max-w-[120px]">
                  {course.교과목명}
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
