import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(req: NextRequest) {
  try {
    // 1. 관리자 권한 확인
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const { data: dbUser } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    if (!dbUser || dbUser.role !== 'admin') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
    }

    const body = await req.json()
    const {
      이수구분,
      이수영역,
      학수번호,
      교과목명,
      '교과목명(영문)': 교과목명영문,
      담당교수,
      강의실,
      '시간표(교시)': 시간표교시,
      '시간표(시간)': 시간표시간,
      교시유형,
      단가,
      학점,
      시수,
      이론,
      실습,
      정원,
      수업구분,
      수업유형,
      성적평가,
      원어강의,
    } = body

    if (!이수구분 || !이수영역 || !교과목명 || 학점 === undefined || 단가 === undefined) {
      return NextResponse.json(
        { error: '필수 입력 항목(이수구분, 이수영역, 교과목명, 학점, 단가)을 입력해주세요.' },
        { status: 400 }
      )
    }

    const numCredits = Number(학점)
    const numPricePerCredit = Number(단가)
    const calculatedPrice = numCredits * numPricePerCredit

    const admin = createAdminClient()
    const { data: newCourse, error } = await admin
      .from('courses')
      .insert({
        이수구분,
        이수영역,
        학수번호: 학수번호 || null,
        교과목명,
        '교과목명(영문)': 교과목명영문 || null,
        담당교수: 담당교수 || null,
        강의실: 강의실 || null,
        '시간표(교시)': 시간표교시 || null,
        '시간표(시간)': 시간표시간 || null,
        교시유형: 교시유형 || null,
        학점: numCredits,
        단가: numPricePerCredit,
        수강가격: calculatedPrice,
        시수: 시수 !== undefined && 시수 !== '' ? Number(시수) : numCredits,
        이론: 이론 !== undefined && 이론 !== '' ? Number(이론) : numCredits,
        실습: 실습 !== undefined && 실습 !== '' ? Number(실습) : 0,
        정원: 정원 !== undefined && 정원 !== '' ? Number(정원) : null,
        수업구분: 수업구분 || null,
        수업유형: 수업유형 || null,
        성적평가: 성적평가 || null,
        원어강의: 원어강의 || 'N',
      })
      .select()
      .single()

    if (error) {
      console.error('Error inserting course:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, course: newCourse })
  } catch (err: any) {
    console.error('Unexpected error in POST /api/admin/courses:', err)
    return NextResponse.json({ error: err.message || '서버 오류' }, { status: 500 })
  }
}

export async function PUT(req: NextRequest) {
  try {
    // 1. 관리자 권한 확인
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const { data: dbUser } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    if (!dbUser || dbUser.role !== 'admin') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
    }

    const body = await req.json()
    const {
      순번,
      이수구분,
      이수영역,
      학수번호,
      교과목명,
      '교과목명(영문)': 교과목명영문,
      담당교수,
      강의실,
      '시간표(교시)': 시간표교시,
      '시간표(시간)': 시간표시간,
      교시유형,
      단가,
      학점,
      시수,
      이론,
      실습,
      정원,
      수업구분,
      수업유형,
      성적평가,
      원어강의,
    } = body

    if (!순번) {
      return NextResponse.json({ error: '수정할 교과목 순번이 누락되었습니다.' }, { status: 400 })
    }

    const numCredits = Number(학점)
    const numPricePerCredit = Number(단가)
    const calculatedPrice = numCredits * numPricePerCredit

    const admin = createAdminClient()
    const { data: updatedCourse, error } = await admin
      .from('courses')
      .update({
        이수구분,
        이수영역,
        학수번호: 학수번호 || null,
        교과목명,
        '교과목명(영문)': 교과목명영문 || null,
        담당교수: 담당교수 || null,
        강의실: 강의실 || null,
        '시간표(교시)': 시간표교시 || null,
        '시간표(시간)': 시간표시간 || null,
        교시유형: 교시유형 || null,
        학점: numCredits,
        단가: numPricePerCredit,
        수강가격: calculatedPrice,
        시수: 시수 !== undefined && 시수 !== '' ? Number(시수) : numCredits,
        이론: 이론 !== undefined && 이론 !== '' ? Number(이론) : numCredits,
        실습: 실습 !== undefined && 실습 !== '' ? Number(실습) : 0,
        정원: 정원 !== undefined && 정원 !== '' ? Number(정원) : null,
        수업구분: 수업구분 || null,
        수업유형: 수업유형 || null,
        성적평가: 성적평가 || null,
        원어강의: 원어강의 || 'N',
      })
      .eq('순번', 순번)
      .select()
      .single()

    if (error) {
      console.error('Error updating course:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, course: updatedCourse })
  } catch (err: any) {
    console.error('Unexpected error in PUT /api/admin/courses:', err)
    return NextResponse.json({ error: err.message || '서버 오류' }, { status: 500 })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    // 1. 관리자 권한 확인
    const supabase = await createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })
    }

    const { data: dbUser } = await supabase
      .from('users')
      .select('role')
      .eq('id', user.id)
      .maybeSingle()

    if (!dbUser || dbUser.role !== 'admin') {
      return NextResponse.json({ error: '관리자 권한이 필요합니다.' }, { status: 403 })
    }

    const { searchParams } = new URL(req.url)
    const courseId = searchParams.get('id')

    if (!courseId) {
      return NextResponse.json({ error: '삭제할 교과목 ID가 필요합니다.' }, { status: 400 })
    }

    const admin = createAdminClient()

    // 2. 주문 이력(order_items) 존재 여부 검사
    const { count: orderItemsCount, error: checkError } = await admin
      .from('order_items')
      .select('id', { count: 'exact', head: true })
      .eq('course_id', Number(courseId))

    if (checkError) {
      console.error('Error checking order_items:', checkError)
      return NextResponse.json({ error: '주문 이력 확인 중 오류가 발생했습니다.' }, { status: 500 })
    }

    if (orderItemsCount && orderItemsCount > 0) {
      return NextResponse.json(
        { error: '주문 이력이 있는 교과목은 삭제할 수 없습니다.' },
        { status: 400 }
      )
    }

    // 3. 교과목 삭제 실행
    const { error: deleteError } = await admin
      .from('courses')
      .delete()
      .eq('순번', Number(courseId))

    if (deleteError) {
      console.error('Error deleting course:', deleteError)
      return NextResponse.json({ error: deleteError.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, deletedId: courseId })
  } catch (err: any) {
    console.error('Unexpected error in DELETE /api/admin/courses:', err)
    return NextResponse.json({ error: err.message || '서버 오류' }, { status: 500 })
  }
}
