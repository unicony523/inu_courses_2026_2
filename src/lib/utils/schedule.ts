// 최대 수강신청 가능 학점 상수
export const MAX_ALLOWED_CREDITS = 18

export interface TimeSlot {
  day: string // '월', '화', '수', '목', '금', '토', '일'
  startMinutes: number // 09:00 -> 540
  endMinutes: number // 09:50 -> 590
  rawText: string
}

/**
 * 'HH:mm' 형식 문자열을 0시 기준 분(minute) 단위 숫자로 변환
 * 예: "09:30" -> 570
 */
export function timeStringToMinutes(timeStr: string): number {
  const [hh, mm] = timeStr.trim().split(':').map((v) => parseInt(v, 10))
  return (hh || 0) * 60 + (mm || 0)
}

/**
 * 시간표 문자열에서 요일 및 시간 구간 목록을 파싱
 * 예시 입력: "[12-402:화(09:00~09:50)(10:00~10:50)]"
 * 반환값: [ { day: '화', startMinutes: 540, endMinutes: 590 }, { day: '화', startMinutes: 600, endMinutes: 650 } ]
 */
export function parseSchedule(scheduleText?: string | null): TimeSlot[] {
  if (!scheduleText || typeof scheduleText !== 'string') return []

  const slots: TimeSlot[] = []

  // 대괄호 블록 단위 분리 (여러 강의실/요일이 있을 수 있음)
  const blockRegex = /\[([^\]]+)\]/g
  let blockMatch: RegExpExecArray | null

  while ((blockMatch = blockRegex.exec(scheduleText)) !== null) {
    const blockContent = blockMatch[1] // 예: "12-402:화(09:00~09:50)(10:00~10:50)"
    const colonIdx = blockContent.indexOf(':')
    const timePart = colonIdx !== -1 ? blockContent.substring(colonIdx + 1) : blockContent

    // 요일 찾기 (월, 화, 수, 목, 금, 토, 일)
    const dayMatch = timePart.match(/([월화수목금토일])\s*\(/)
    if (!dayMatch) continue

    const day = dayMatch[1]

    // 시간 구간 정규식: (HH:mm~HH:mm)
    const rangeRegex = /\((\d{1,2}:\d{2})\s*~\s*(\d{1,2}:\d{2})\)/g
    let rangeMatch: RegExpExecArray | null

    while ((rangeMatch = rangeRegex.exec(timePart)) !== null) {
      const startTime = rangeMatch[1]
      const endTime = rangeMatch[2]

      slots.push({
        day,
        startMinutes: timeStringToMinutes(startTime),
        endMinutes: timeStringToMinutes(endTime),
        rawText: `${day} ${startTime}~${endTime}`,
      })
    }
  }

  return slots
}

/**
 * 두 교과목의 시간 슬롯 간 충돌 여부 검사
 * 같은 요일에 (StartA < EndB && StartB < EndA) 인 경우 충돌
 */
export function isSlotsOverlapping(slotsA: TimeSlot[], slotsB: TimeSlot[]): boolean {
  for (const a of slotsA) {
    for (const b of slotsB) {
      if (a.day === b.day) {
        // 시간이 겹치는 조건 (경계가 맞닿는 경우(09:50 == 09:50)는 겹치지 않음)
        if (a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes) {
          return true
        }
      }
    }
  }
  return false
}

/**
 * 특정 교과목의 시간표와 다른 교과목의 시간표가 충돌하는지 검사
 */
export function checkScheduleConflict(
  scheduleA?: string | null,
  scheduleB?: string | null
): boolean {
  const slotsA = parseSchedule(scheduleA)
  const slotsB = parseSchedule(scheduleB)
  return isSlotsOverlapping(slotsA, slotsB)
}
