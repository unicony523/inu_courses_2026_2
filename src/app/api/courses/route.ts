import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const category = searchParams.get('category')
  const subCategory = searchParams.get('subCategory')
  const searchType = searchParams.get('searchType') || 'course' // 'course' | 'professor'
  const queryText = searchParams.get('query')?.trim() || ''
  const page = parseInt(searchParams.get('page') || '1', 10)
  const pageSize = 24 // 4개씩 6줄 = 24개

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  const supabase = createAdminClient()

  let query = supabase.from('courses').select('*', { count: 'exact' })

  // 1. 이수영역 또는 이수구분 필터
  if (subCategory) {
    query = query.eq('이수영역', subCategory)
  } else if (category) {
    query = query.eq('이수구분', category)
  }

  // 2. 검색어 필터 (교과목명 또는 담당교수 일부 검색)
  if (queryText) {
    if (searchType === 'professor') {
      query = query.ilike('담당교수', `%${queryText}%`)
    } else {
      query = query.ilike('교과목명', `%${queryText}%`)
    }
  }

  // 순번 순 정렬
  query = query.order('순번', { ascending: true }).range(from, to)

  const { data, count, error } = await query

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  const totalPages = Math.ceil((count || 0) / pageSize)

  return NextResponse.json({
    courses: data || [],
    totalCount: count || 0,
    page,
    pageSize,
    totalPages,
  })
}
