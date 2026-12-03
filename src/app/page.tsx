import MainLayoutClient from '@/components/MainLayoutClient'
import { createAdminClient } from '@/lib/supabase/admin'
import { Course } from '@/types/course'

// 캐시되지 않는 데이터 접근 시 프리렌더 차단 허용
export const instant = false

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

async function getCoursesData() {
  const supabase = createAdminClient()

  // 1. 기초교양 (학문의기초) 60개 조회 후 8개 무작위 선택
  const { data: basicList } = await supabase
    .from('courses')
    .select('*')
    .eq('이수영역', '학문의기초')
    .limit(60)

  // 2. 핵심교양 60개 조회 후 8개 무작위 선택
  const { data: coreList } = await supabase
    .from('courses')
    .select('*')
    .eq('이수구분', '핵심교양')
    .limit(60)

  // 3. 심화교양 60개 조회 후 8개 무작위 선택
  const { data: advancedList } = await supabase
    .from('courses')
    .select('*')
    .eq('이수구분', '심화교양')
    .limit(60)

  const basicCourses: Course[] = shuffleArray((basicList as Course[]) || []).slice(0, 8)
  const coreCourses: Course[] = shuffleArray((coreList as Course[]) || []).slice(0, 8)
  const advancedCourses: Course[] = shuffleArray((advancedList as Course[]) || []).slice(0, 8)

  return {
    basicCourses,
    coreCourses,
    advancedCourses,
  }
}

export default async function Home() {
  const { basicCourses, coreCourses, advancedCourses } = await getCoursesData()

  return (
    <MainLayoutClient
      basicCourses={basicCourses}
      coreCourses={coreCourses}
      advancedCourses={advancedCourses}
    />
  )
}
